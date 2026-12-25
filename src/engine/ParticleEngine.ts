import * as THREE from 'three'
import type { EngineConfig, ParticleData } from '../types'
import { useStore } from '../store'

export class ParticleEngine {
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private renderer?: THREE.WebGLRenderer
  private points?: THREE.Points
  private geometry?: THREE.BufferGeometry
  private material?: THREE.ShaderMaterial
  private targets = new Float32Array(0)
  private particles: ParticleData[] = []
  private isPlaying = false
  private elapsed = 0

  constructor(scene: THREE.Scene, camera: THREE.Camera, _config: EngineConfig, renderer?: THREE.WebGLRenderer) {
    this.scene = scene
    this.camera = camera as THREE.PerspectiveCamera
    this.renderer = renderer
  }

  public updateParticles(particles: ParticleData[]): void {
    this.particles = particles
    const positions = new Float32Array(particles.length * 3)
    const colors = new Float32Array(particles.length * 3)
    this.targets = new Float32Array(particles.length * 3)
    particles.forEach((particle, index) => {
      positions[index * 3] = particle.targetX
      positions[index * 3 + 1] = particle.targetY
      positions[index * 3 + 2] = particle.targetZ
      this.targets[index * 3] = particle.targetX
      this.targets[index * 3 + 1] = particle.targetY
      this.targets[index * 3 + 2] = particle.targetZ
      colors[index * 3] = particle.r / 255
      colors[index * 3 + 1] = particle.g / 255
      colors[index * 3 + 2] = particle.b / 255
    })
    if (!this.geometry) {
      this.geometry = new THREE.BufferGeometry()
      this.material = new THREE.ShaderMaterial({
        uniforms: {
          uSize: { value: 0.025 },
          uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
          uCustomColor: { value: new THREE.Color('#ffffff') },
          uUseCustomColor: { value: 0 }
        },
        vertexShader: `
          attribute float particleSize;
          varying vec3 vColor;
          uniform float uSize;
          uniform float uPixelRatio;
          void main() {
            vColor = color;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            gl_PointSize = uSize * particleSize * uPixelRatio * (90.0 / max(1.0, -mvPosition.z));
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          uniform vec3 uCustomColor;
          uniform float uUseCustomColor;
          void main() {
            vec2 point = gl_PointCoord - vec2(0.5);
            float dist = length(point);
            if (dist > 0.5) discard;
            float edge = 1.0 - smoothstep(0.38, 0.5, dist);
            vec3 finalColor = mix(vColor, uCustomColor, uUseCustomColor);
            gl_FragColor = vec4(finalColor, edge * 0.96);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        vertexColors: true
      })
      this.points = new THREE.Points(this.geometry, this.material)
      this.scene.add(this.points)
    }
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    const particleSizes = new Float32Array(particles.length)
    particles.forEach((particle, index) => { particleSizes[index] = particle.size })
    this.geometry.setAttribute('particleSize', new THREE.BufferAttribute(particleSizes, 1))
    this.setAppearance(useStore.getState().particleSize, useStore.getState().customColor)
  }

  public playAnimation(): void {
    this.elapsed = 0
    this.isPlaying = true
  }
  public pauseAnimation(): void { this.isPlaying = false }
  public resetAnimation(): void {
    this.isPlaying = false
    this.elapsed = 0
    if (!this.geometry) return
    const position = this.geometry.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i < this.particles.length; i++) {
      position.setXYZ(i, this.targets[i * 3], this.targets[i * 3 + 1], this.targets[i * 3 + 2])
    }
    position.needsUpdate = true
  }

  public setAppearance(size: number, color: string): void {
    if (this.material) {
      this.material.uniforms.uSize.value = Math.max(0.008, Math.min(0.08, size * 0.010))
      const isWhite = color.toLowerCase() === '#ffffff' || color.toLowerCase() === '#fff'
      this.material.uniforms.uUseCustomColor.value = isWhite ? 0 : 1
      this.material.uniforms.uCustomColor.value.set(color)
      this.material.needsUpdate = true
    }
  }

  public setPreset(_preset: string): void {
    this.elapsed = 0
  }

  public update(delta: number): void {
    if (this.isPlaying) this.elapsed += delta
    if (!this.points || !this.geometry) return
    const position = this.geometry.getAttribute('position') as THREE.BufferAttribute
    const time = this.elapsed
    const preset = useStore.getState().animationPreset
    const duration = Math.max(0.5, useStore.getState().animationDuration)
    const speed = useStore.getState().animationSpeed
    const motionTime = time * speed
    const isPlaying = this.isPlaying
    for (let i = 0; i < this.particles.length; i++) {
      const targetIndex = i * 3
      const x = this.targets[targetIndex]
      const y = this.targets[targetIndex + 1]
      const z = this.targets[targetIndex + 2]
      if (isPlaying) {
        let px = x
        let py = y
        let pz = z
        if (preset === 'ASSEMBLE') {
          const progress = Math.min(1, motionTime / duration)
          const eased = 1 - Math.pow(1 - progress, 3)
          const seed = (i * 47 % 997) / 997
          const scatterX = Math.sin(seed * Math.PI * 2) * (1.8 + (i % 9) * 0.08)
          const scatterY = Math.cos(seed * Math.PI * 3) * (1.1 + (i % 7) * 0.08)
          px = scatterX + (x - scatterX) * eased
          py = scatterY + (y - scatterY) * eased
          pz = (seed - 0.5) * 3 + (z - (seed - 0.5) * 3) * eased
        } else if (preset === 'EXPLOSION') {
          const outward = Math.min(1, motionTime / Math.max(0.8, duration * 0.55))
          const eased = outward < 1 ? 1 - Math.pow(1 - outward, 3) : 1
          const angle = i * 2.399963229728653
          const impulse = (0.35 + (i % 11) * 0.055) * eased
          px = x + Math.cos(angle) * impulse * 2.8
          py = y + Math.sin(angle) * impulse * 2.2
          pz = z + Math.sin(i * 1.7 + motionTime) * eased * 0.9
        } else if (preset === 'REFORM') {
          const progress = Math.min(1, motionTime / duration)
          const reformed = 1 - Math.pow(1 - progress, 3)
          const angle = i * 2.399963229728653
          px = (x + Math.cos(angle) * 1.8) + (x - (x + Math.cos(angle) * 1.8)) * reformed
          py = (y + Math.sin(angle) * 1.35) + (y - (y + Math.sin(angle) * 1.35)) * reformed
          pz = z + Math.sin(i + motionTime) * (1 - reformed) * 0.7
        } else if (preset === 'WAVE') {
          py += Math.sin(motionTime * 2.2 + x * 3.8) * 0.11
          pz += Math.cos(motionTime * 1.7 + x * 2.8) * 0.08
        } else if (preset === 'FLOAT') {
          px += Math.sin(motionTime * 0.9 + i * 0.031) * 0.035
          py += Math.cos(motionTime * 0.75 + i * 0.027) * 0.028
          pz += Math.sin(motionTime * 0.6 + i * 0.019) * 0.045
        } else if (preset === 'ROTATE') {
          const angle = motionTime * 0.42
          px = x * Math.cos(angle) - y * Math.sin(angle)
          py = x * Math.sin(angle) + y * Math.cos(angle)
        } else if (preset === 'DRONE_SHOW') {
          const formation = Math.min(1, motionTime / Math.max(1.2, duration * 0.75))
          const eased = 1 - Math.pow(1 - formation, 4)
          const anticipation = Math.max(0, 1 - motionTime / 0.55)
          const seed = (i * 47 % 997) / 997
          const ringX = Math.cos(seed * Math.PI * 2) * (1.5 + (i % 5) * 0.12)
          const ringY = Math.sin(seed * Math.PI * 2) * (1.0 + (i % 7) * 0.08)
          px = ringX + (x - ringX) * eased + Math.sin(motionTime * 2 + i) * anticipation * 0.08
          py = ringY + (y - ringY) * eased + Math.cos(motionTime * 1.7 + i) * anticipation * 0.08
          pz = (seed - 0.5) * 1.8 + (z - (seed - 0.5) * 1.8) * eased + Math.sin(motionTime * 1.4 + i * 0.021) * 0.05
        }
        position.setXYZ(i, px, py, pz)
      } else {
        // Leave the live position buffer unchanged while paused.
      }
    }
    position.needsUpdate = true
    if (this.renderer) this.renderer.render(this.scene, this.camera)
  }

  public resize(width: number, height: number): void {
    this.renderer?.setSize(width, height)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  public dispose(): void {
    this.geometry?.dispose()
    this.material?.dispose()
    if (this.points) this.scene.remove(this.points)
  }
}
