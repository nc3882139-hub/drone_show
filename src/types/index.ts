// Core types for DOTVERSE - Particle Portrait Generator

export type AnimationPreset =
  | 'ASSEMBLE'
  | 'EXPLOSION'
  | 'REFORM'
  | 'WAVE'
  | 'FLOAT'
  | 'ROTATE'
  | 'DRONE_SHOW'

export type VisualPreset =
  | 'CLASSIC_WHITE'
  | 'PURPLE_NEON'
  | 'CYAN_HOLOGRAPHIC'
  | 'GOLDEN_CINEMATIC'
  | 'RGB_RAINBOW'
  | 'MONOCHROME'
  | 'WARM_SUNSET'
  | 'MULTILAYER_3D'

export type BackgroundType =
  | 'PURE_BLACK'
  | 'DEEP_PURPLE_GRADIENT'
  | 'MIDNIGHT_BLUE'
  | 'SPACE_ENVIRONMENT'
  | 'STARFIELD'
  | 'CUSTOM_COLOR'

export type PerformanceQuality = 'PERFORMANCE' | 'BALANCED' | 'ULTRA'

export interface ParticleData {
  id: number
  x: number
  y: number
  z: number
  targetX: number
  targetY: number
  targetZ: number
  r: number
  g: number
  b: number
  a: number
  size: number
  opacity: number
  brightness: number
  speed: number
  offset: number
}

export interface PointLightConfig {
  position: { x: number; y: number; z: number }
  color: string
  intensity: number
  distance: number
}

export interface AppState {
  // Image
  image: File | null
  imagePreview: string | null
  imageWidth: number
  imageHeight: number
  setImage: (file: File | null) => void
  setImagePreview: (url: string | null) => void
  setImageDimensions: (w: number, h: number) => void
  clearImage: () => void

  // Particles
  particles: ParticleData[]
  particleCount: number
  particleSize: number
  particleDensity: number
  setParticles: (particles: ParticleData[]) => void
  setParticleCount: (count: number) => void
  setParticleSize: (size: number) => void
  setParticleDensity: (density: number) => void

  // Animation
  animationPreset: AnimationPreset
  animationSpeed: number
  isPlaying: boolean
  isProcessing: boolean
  setAnimationPreset: (preset: AnimationPreset) => void
  setAnimationSpeed: (speed: number) => void
  togglePlay: () => void
  setPlaying: (playing: boolean) => void
  setProcessing: (processing: boolean) => void

  // Visual
  visualPreset: VisualPreset
  customColor: string
  glowIntensity: number
  setVisualPreset: (preset: VisualPreset) => void
  setCustomColor: (color: string) => void
  setGlowIntensity: (intensity: number) => void

  // Background
  backgroundType: BackgroundType
  customBgColor: string
  setBackgroundType: (type: BackgroundType) => void
  setCustomBgColor: (color: string) => void

  // Text
  customText: string
  textFontSize: number
  textPosition: 'top' | 'bottom' | 'left' | 'right' | 'center'
  textColor: string
  textRotation: number
  setCustomText: (text: string) => void
  setTextFontSize: (size: number) => void
  setTextPosition: (position: 'top' | 'bottom' | 'left' | 'right' | 'center') => void
  setTextColor: (color: string) => void
  setTextRotation: (rotation: number) => void

  // Camera
  cameraDistance: number
  cameraRotation: number
  setCameraDistance: (distance: number) => void
  setCameraRotation: (rotation: number) => void

  // Depth
  depthEnabled: boolean
  depthAmount: number
  setDepthEnabled: (enabled: boolean) => void
  setDepthAmount: (amount: number) => void

  // Quality
  quality: PerformanceQuality
  setQuality: (quality: PerformanceQuality) => void

  // Timeline
  timelineProgress: number
  animationDuration: number
  setTimelineProgress: (progress: number) => void
  setAnimationDuration: (duration: number) => void

  // Export
  exportFormat: 'PNG' | 'VIDEO'
  videoDuration: number
  videoFps: number
  videoResolution: '720' | '1080' | '4K'
  setExportFormat: (format: 'PNG' | 'VIDEO') => void
  setVideoDuration: (duration: number) => void
  setVideoFps: (fps: number) => void
  setVideoResolution: (res: '720' | '1080' | '4K') => void

  // History
  history: AppStateSnapshot[]
  historyIndex: number
  saveHistory: (snapshot: AppStateSnapshot) => void
  undo: () => void
  redo: () => void
}

export interface AppStateSnapshot {
  animationPreset: AnimationPreset
  visualPreset: VisualPreset
  backgroundType: BackgroundType
  particleCount: number
  particleSize: number
  particleDensity: number
  glowIntensity: number
  customColor: string
  customText: string
  textFontSize: number
  textPosition: 'top' | 'bottom' | 'left' | 'right' | 'center'
  textColor: string
  textRotation: number
  cameraDistance: number
  cameraRotation: number
  depthEnabled: boolean
  depthAmount: number
  quality: PerformanceQuality
  animationDuration: number
}

export interface EngineConfig {
  width: number
  height: number
  pixelRatio: number
  maxParticles: number
  quality: PerformanceQuality
  depthEnabled: boolean
  depthAmount: number
  animationPreset: AnimationPreset
  animationSpeed: number
  particleSize: number
  particleDensity: number
  glowIntensity: number
  customColor: string
  visualPreset: VisualPreset
  cameraDistance: number
  cameraRotation: number
}

export interface TextureData {
  width: number
  height: number
  data: Uint8ClampedArray
}
