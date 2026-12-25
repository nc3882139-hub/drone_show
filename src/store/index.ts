import { create } from 'zustand'
import type { AppState } from '../types'

interface EngineConfig {
  width: number
  height: number
  pixelRatio: number
  maxParticles: number
  quality: string
  depthEnabled: boolean
  depthAmount: number
  animationPreset: string
  animationSpeed: number
  particleSize: number
  particleDensity: number
  glowIntensity: number
  customColor: string
  visualPreset: string
  cameraDistance: number
  cameraRotation: number
}

interface EngineState extends AppState {
  engineConfig: EngineConfig
  setEngineConfig: (config: EngineConfig) => void
  reset: () => void
}

const initialState: EngineState = {
  image: null,
  imagePreview: null,
  imageWidth: 0,
  imageHeight: 0,
  setImage: () => {},
  setImagePreview: () => {},
  setImageDimensions: () => {},
  clearImage: () => {},

  particles: [],
  particleCount: 5000,
  particleSize: 1,
  particleDensity: 1,
  setParticles: () => {},
  setParticleCount: () => {},
  setParticleSize: () => {},
  setParticleDensity: () => {},

  animationPreset: 'ASSEMBLE',
  animationSpeed: 1,
  isPlaying: false,
  isProcessing: false,
  setAnimationPreset: () => {},
  setAnimationSpeed: () => {},
  togglePlay: () => {},
  setPlaying: () => {},
  setProcessing: () => {},

  visualPreset: 'CLASSIC_WHITE',
  customColor: '#ffffff',
  glowIntensity: 1,
  setVisualPreset: () => {},
  setCustomColor: () => {},
  setGlowIntensity: () => {},

  backgroundType: 'PURE_BLACK',
  customBgColor: '#000000',
  setBackgroundType: () => {},
  setCustomBgColor: () => {},

  customText: '',
  textFontSize: 1,
  textPosition: 'bottom',
  textColor: '#ffffff',
  textRotation: 0,
  setCustomText: () => {},
  setTextFontSize: () => {},
  setTextPosition: () => {},
  setTextColor: () => {},
  setTextRotation: () => {},

  cameraDistance: 3,
  cameraRotation: 0,
  setCameraDistance: () => {},
  setCameraRotation: () => {},

  depthEnabled: false,
  depthAmount: 0.5,
  setDepthEnabled: () => {},
  setDepthAmount: () => {},

  quality: 'BALANCED',
  setQuality: () => {},

  timelineProgress: 0,
  animationDuration: 3,
  setTimelineProgress: () => {},
  setAnimationDuration: () => {},

  exportFormat: 'PNG',
  videoDuration: 5,
  videoFps: 30,
  videoResolution: '1080',
  setExportFormat: () => {},
  setVideoDuration: () => {},
  setVideoFps: () => {},
  setVideoResolution: () => {},

  history: [],
  historyIndex: -1,
  saveHistory: () => {},
  undo: () => {},
  redo: () => {},

  engineConfig: {
    width: 800,
    height: 600,
    pixelRatio: 1,
    maxParticles: 5000,
    quality: 'BALANCED',
    depthEnabled: false,
    depthAmount: 0.5,
    animationPreset: 'ASSEMBLE',
    animationSpeed: 1,
    particleSize: 1,
    particleDensity: 1,
    glowIntensity: 1,
    customColor: '#ffffff',
    visualPreset: 'CLASSIC_WHITE',
    cameraDistance: 5,
    cameraRotation: 0,
  },
  setEngineConfig: () => {},
  reset: () => {}
}

export const useStore = create<EngineState>()(
  (set, get) => ({
    ...initialState,

    setImage: (file) => {
      const state = get()
      const prevImage = state.image
      if (prevImage && prevImage !== file) {
        URL.revokeObjectURL(prevImage as any)
      }

      if (file) {
        const url = URL.createObjectURL(file)
        set(state => ({
          ...state,
          image: file,
          imagePreview: url,
          imageWidth: 0,
          imageHeight: 0
        }))
      } else {
        set(state => ({
          ...state,
          image: null,
          imagePreview: null,
          imageWidth: 0,
          imageHeight: 0
        }))
      }
    },

    setImagePreview: (url) => {
      set(state => ({
        ...state,
        imagePreview: url
      }))
    },

    setImageDimensions: (width, height) => {
      set(state => ({
        ...state,
        imageWidth: width,
        imageHeight: height
      }))
    },

    clearImage: () => {
      const state = get()
      if (state.imagePreview) {
        try { URL.revokeObjectURL(state.imagePreview) } catch {}
      }
      set(state => ({
        ...state,
        image: null,
        imagePreview: null,
        imageWidth: 0,
        imageHeight: 0
      }))
    },

    setParticles: (particles) => {
      set(state => ({ ...state, particles }))
    },

    setParticleCount: (count) => {
      set(state => ({ ...state, particleCount: Math.max(100, count) }))
    },

    setParticleSize: (size) => {
      set(state => ({ ...state, particleSize: Math.max(0.1, Math.min(10, size)) }))
    },

    setParticleDensity: (density) => {
      set(state => ({ ...state, particleDensity: Math.max(1, Math.min(10, density)) }))
    },

    setAnimationPreset: (preset) => {
      set(state => ({ ...state, animationPreset: preset }))
    },

    setAnimationSpeed: (speed) => {
      set(state => ({ ...state, animationSpeed: Math.max(0.1, Math.min(2, speed)) }))
    },

    togglePlay: () => {
      set(state => ({ ...state, isPlaying: !state.isPlaying }))
    },

    setPlaying: (playing) => {
      set(state => ({ ...state, isPlaying: playing }))
    },

    setProcessing: (processing) => {
      set(state => ({ ...state, isProcessing: processing }))
    },

    setVisualPreset: (preset) => {
      set(state => ({ ...state, visualPreset: preset }))
    },

    setCustomColor: (color) => {
      set(state => ({ ...state, customColor: color }))
    },

    setGlowIntensity: (intensity) => {
      set(state => ({ ...state, glowIntensity: Math.max(0, Math.min(5, intensity)) }))
    },

    setBackgroundType: (type) => {
      set(state => ({ ...state, backgroundType: type }))
    },

    setCustomBgColor: (color) => {
      set(state => ({ ...state, customBgColor: color }))
    },

    setCustomText: (text) => {
      set(state => ({ ...state, customText: text }))
    },

    setTextFontSize: (size) => {
      set(state => ({ ...state, textFontSize: Math.max(0.5, Math.min(10, size)) }))
    },

    setTextPosition: (position) => {
      set(state => ({ ...state, textPosition: position }))
    },

    setTextColor: (color) => {
      set(state => ({ ...state, textColor: color }))
    },

    setTextRotation: (rotation) => {
      set(state => ({ ...state, textRotation: rotation }))
    },

    setCameraDistance: (distance) => {
      set(state => ({ ...state, cameraDistance: Math.max(0.5, Math.min(10, distance)) }))
    },

    setCameraRotation: (rotation) => {
      set(state => ({ ...state, cameraRotation: rotation }))
    },

    setDepthEnabled: (enabled) => {
      set(state => ({ ...state, depthEnabled: enabled }))
    },

    setDepthAmount: (amount) => {
      set(state => ({ ...state, depthAmount: Math.max(0, Math.min(1, amount)) }))
    },

    setQuality: (quality) => {
      set(state => ({ ...state, quality }))
    },

    setTimelineProgress: (progress) => {
      set(state => ({ ...state, timelineProgress: progress }))
    },

    setAnimationDuration: (duration) => {
      set(state => ({ ...state, animationDuration: Math.max(1, Math.min(10, duration)) }))
    },

    setExportFormat: (format) => {
      set(state => ({ ...state, exportFormat: format }))
    },

    setVideoDuration: (duration) => {
      set(state => ({ ...state, videoDuration: Math.max(1, Math.min(10, duration)) }))
    },

    setVideoFps: (fps) => {
      set(state => ({ ...state, videoFps: Math.max(1, Math.min(60, fps)) }))
    },

    setVideoResolution: (resolution) => {
      set(state => ({ ...state, videoResolution: resolution }))
    },

    saveHistory: (snapshot) => {
      const newHistory = [...get().history]
      newHistory.push(snapshot)
      set(state => ({
        ...state,
        history: newHistory,
        historyIndex: newHistory.length - 1
      }))
    },

    undo: () => {
      const currentIndex = get().historyIndex
      if (currentIndex > 0) {
        set(state => {
          const newIndex = currentIndex - 1
          return {
            ...state,
            historyIndex: newIndex
          }
        })
      }
    },

    redo: () => {
      const currentIndex = get().historyIndex
      const maxIndex = get().history.length - 1
      if (currentIndex < maxIndex) {
        set(state => {
          const newIndex = currentIndex + 1
          return {
            ...state,
            historyIndex: newIndex
          }
        })
      }
    },

    reset: () => {
      set({
        ...initialState,
        image: null,
        imagePreview: null,
        particles: [],
        isProcessing: false,
        isPlaying: false
      })
    },

    setEngineConfig: (config) => {
      set(state => ({ ...state, engineConfig: config }))
    }
  })
)