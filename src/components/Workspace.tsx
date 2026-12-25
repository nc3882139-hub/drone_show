import { useEffect, useRef, useState } from 'react'
import type { ParticleEngine } from '../engine/ParticleEngine'
import { loadImageAsData, sampleParticlesFromLuminance } from '../engine/imageProcessor'
import { useStore } from '../store'

export default function Workspace() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const engineRef = useRef<ParticleEngine | null>(null)
  const [status, setStatus] = useState('Upload a portrait to begin')
  const [exporting, setExporting] = useState(false)
  const [comparison, setComparison] = useState(false)
  const [originalPreview, setOriginalPreview] = useState<string | null>(null)
  const [processedPreview, setProcessedPreview] = useState<string | null>(null)
  const state = useStore()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false
    let frame = 0
    let cleanup = () => {}
    void Promise.all([import('three'), import('../engine/ParticleEngine')]).then(([THREE, engineModule]) => {
      if (cancelled) return
      const scene = new THREE.Scene()
      scene.background = new THREE.Color(0x080812)
      const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
      camera.position.z = 4
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
      const quality = useStore.getState().quality
      const pixelRatio = quality === 'ULTRA' ? 2 : quality === 'BALANCED' ? 1.75 : 1.25
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, pixelRatio))
      const engine = new engineModule.ParticleEngine(scene, camera, {
        width: 800, height: 600, pixelRatio: 1, maxParticles: 12000,
        quality: 'BALANCED', depthEnabled: false, depthAmount: 0.5,
        animationPreset: 'ASSEMBLE', animationSpeed: 1, particleSize: 1,
        particleDensity: 1, glowIntensity: 1, customColor: '#ffffff',
        visualPreset: 'CLASSIC_WHITE', cameraDistance: 4, cameraRotation: 0
      }, renderer)
      engineRef.current = engine

      const resize = () => {
        const rect = canvas.getBoundingClientRect()
        renderer.setSize(rect.width, rect.height, false)
        camera.aspect = rect.width / Math.max(1, rect.height)
        camera.updateProjectionMatrix()
      }
      resize()
      window.addEventListener('resize', resize)

      let previous = performance.now()
      const animate = (now: number) => {
        const delta = Math.min(0.05, (now - previous) / 1000)
        previous = now
        engine.update(delta)
        frame = requestAnimationFrame(animate)
      }
      frame = requestAnimationFrame(animate)
      cleanup = () => {
        cancelAnimationFrame(frame)
        window.removeEventListener('resize', resize)
        engine.dispose()
        renderer.dispose()
        engineRef.current = null
      }
    })
    return () => {
      cancelled = true
      cleanup()
    }
  }, [])

  useEffect(() => {
    engineRef.current?.setAppearance(state.particleSize, state.customColor)
  }, [state.particleSize, state.customColor])

  useEffect(() => {
    if (state.isPlaying) engineRef.current?.playAnimation()
    else engineRef.current?.pauseAnimation()
  }, [state.isPlaying])

  useEffect(() => {
    if (state.particles.length) engineRef.current?.updateParticles(state.particles)
  }, [state.particles])

  const processFile = async (file: File, overrideParticleCount?: number) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setStatus('Please choose a JPG, PNG, or WebP image')
      return
    }
    setStatus('Processing photograph...')
    useStore.getState().setProcessing(true)
    try {
      const texture = await loadImageAsData(file)
      const requestedCount = overrideParticleCount ?? useStore.getState().particleCount
      const qualityProfile = useStore.getState().quality
      const targetDimension = qualityProfile === 'ULTRA' ? 1200 : qualityProfile === 'BALANCED' ? 800 : 560
      const scale = Math.max(1, Math.floor(Math.max(texture.width, texture.height) / targetDimension))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.floor(texture.width / scale))
      canvas.height = Math.max(1, Math.floor(texture.height / scale))
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('Canvas 2D is unavailable')
      const source = document.createElement('canvas')
      source.width = texture.width
      source.height = texture.height
      source.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(texture.data), texture.width, texture.height), 0, 0)
      context.drawImage(source, 0, 0, canvas.width, canvas.height)
      const reduced = context.getImageData(0, 0, canvas.width, canvas.height)
      setOriginalPreview(previous => {
        if (previous) URL.revokeObjectURL(previous)
        return URL.createObjectURL(file)
      })
      setProcessedPreview(canvas.toDataURL('image/png'))
      const sampled = sampleParticlesFromLuminance(
        { width: canvas.width, height: canvas.height, data: reduced.data },
        requestedCount,
        state.particleDensity
      )
      useStore.getState().setParticles(sampled.particles)
      useStore.getState().setImage(file)
      useStore.getState().setImageDimensions(texture.width, texture.height)
      setStatus(`${sampled.particles.length.toLocaleString()} particles generated`)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Unable to process image')
    } finally {
      useStore.getState().setProcessing(false)
    }
  }

  const exportPng = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob(blob => {
      if (!blob) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'dotverse-portrait.png'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }, 'image/png')
  }

  const exportVideo = async () => {
    const canvas = canvasRef.current
    if (!canvas || typeof canvas.captureStream !== 'function') {
      setStatus('Video recording is not supported by this browser')
      return
    }
    setExporting(true)
    setStatus('Recording animation...')
    useStore.getState().setPlaying(true)
    let stream: MediaStream | undefined
    try {
      stream = canvas.captureStream(state.videoFps)
      const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
        .find(type => MediaRecorder.isTypeSupported(type))
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)
      const chunks: Blob[] = []
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data) }
      const stopped = new Promise<void>(resolve => { recorder.onstop = () => resolve() })
      recorder.start()
      await new Promise(resolve => setTimeout(resolve, state.videoDuration * 1000))
      recorder.stop()
      await stopped
      const blob = new Blob(chunks, { type: 'video/webm' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'dotverse-animation.webm'
      link.click()
      setStatus('Video exported')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Video export failed')
    } finally {
      useStore.getState().setPlaying(false)
      setExporting(false)
      stream?.getTracks().forEach(track => track.stop())
    }
  }

  return (
    <div className="dotverse-shell">
      <header>
        <div className="brand">DOTVERSE</div>
        <div className="project-name">Cinematic Particle Portrait Studio</div>
        <div className="header-actions">
          <button onClick={exportPng}>Export PNG</button>
          <button onClick={exportVideo} disabled={exporting}>{exporting ? 'Recording...' : 'Export WebM'}</button>
        </div>
      </header>
      <main>
        <aside className="left-panel">
          <button type="button" onClick={() => setComparison(value => !value)} disabled={!state.particles.length}>
            {comparison ? 'Hide comparison' : 'Compare stages'}
          </button>
          <label className="upload-button">
            Upload photograph
            <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={event => {
              const file = event.target.files?.[0]
              if (file) void processFile(file)
            }} />
          </label>
          <div className="control">
            <label>Particles {state.particleCount}</label>
            <input type="range" min="500" max="30000" step="500" value={state.particleCount} onChange={event => {
              const count = Number(event.target.value)
              state.setParticleCount(count)
              if (state.image) void processFile(state.image, count)
            }} />
          </div>
          <div className="control">
            <label>Particle size {state.particleSize}</label>
            <input type="range" min="0.1" max="5" step="0.1" value={state.particleSize} onChange={event => state.setParticleSize(Number(event.target.value))} />
          </div>
          <div className="control">
            <label>Custom color</label>
            <input type="color" value={state.customColor} onChange={event => state.setCustomColor(event.target.value)} />
          </div>
          <div className="control">
            <label htmlFor="render-quality">Render quality</label>
            <select id="render-quality" value={state.quality} onChange={event => {
              state.setQuality(event.target.value as 'PERFORMANCE' | 'BALANCED' | 'ULTRA')
              if (state.image) void processFile(state.image)
            }}>
              <option value="PERFORMANCE">STANDARD</option>
              <option value="BALANCED">HIGH</option>
              <option value="ULTRA">ULTRA</option>
            </select>
          </div>
        </aside>
        <section className="canvas-stage">
          <div className={comparison ? 'comparison-grid' : 'particle-grid'}>
            {comparison && (
              <>
                <div className="comparison-panel">
                  <strong>Original</strong>
                  {originalPreview && <img src={originalPreview} alt="Original photograph" />}
                </div>
                <div className="comparison-panel">
                  <strong>Processed sampling</strong>
                  {processedPreview && <img src={processedPreview} alt="Processed sampling image" />}
                </div>
              </>
            )}
            <div className="particle-slot">
              <canvas ref={canvasRef} />
              {!state.particles.length && <div className="empty-state">Choose a photograph to generate a particle portrait</div>}
            </div>
          </div>
        </section>
        <aside className="right-panel">
          <h3>Animation</h3>
          {(['ASSEMBLE','EXPLOSION','REFORM','WAVE','FLOAT','ROTATE','DRONE_SHOW'] as const).map(preset => (
            <button key={preset} className={state.animationPreset === preset ? 'active' : ''} onClick={() => {
              if (!state.particles.length) {
                setStatus('Upload a photograph before starting an animation')
                return
              }
              engineRef.current?.resetAnimation()
              state.setAnimationPreset(preset)
              engineRef.current?.setPreset(preset)
              state.setPlaying(true)
              engineRef.current?.playAnimation()
              setStatus(`${preset} animation started`)
            }}>
              {preset}
            </button>
          ))}
          <div className="control">
            <label>Speed {state.animationSpeed}</label>
            <input type="range" min="0.1" max="2" step="0.1" value={state.animationSpeed} onChange={event => state.setAnimationSpeed(Number(event.target.value))} />
          </div>
          <div className="control">
            <label>Video duration {state.videoDuration}s</label>
            <input type="range" min="1" max="10" value={state.videoDuration} onChange={event => state.setVideoDuration(Number(event.target.value))} />
          </div>
        </aside>
      </main>
      <footer>
        <button onClick={() => state.setPlaying(!state.isPlaying)}>{state.isPlaying ? 'Pause' : 'Play'}</button>
        <button onClick={() => { engineRef.current?.resetAnimation(); state.setPlaying(false) }}>Reset</button>
        <button onClick={() => { engineRef.current?.resetAnimation(); state.setPlaying(true) }}>Replay</button>
        <span>{status}</span>
        {state.particles.length > 0 && <span>{state.particles.length.toLocaleString()} particles active</span>}
      </footer>
    </div>
  )
}
