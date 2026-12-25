/**
 * Image processing engine for DOTVERSE particle portrait generator
 * Handles image loading, resizing, and luminance sampling
 */

import type { ParticleData, TextureData } from '../types'

/**
 * Read image file and extract pixel data
 */
export async function loadImageAsData(file: File): Promise<TextureData> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        URL.revokeObjectURL(objectUrl)
        reject(new Error('Could not get canvas context'))
        return
      }
      ctx.drawImage(img, 0, 0)
      const data = ctx.getImageData(0, 0, img.width, img.height).data
      URL.revokeObjectURL(objectUrl)
      resolve({
        width: img.width,
        height: img.height,
        data
      })
    }
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl)
      reject(err)
    }
    img.src = objectUrl
  })
}

/**
 * Downsample image using bicubic-like algorithm for better quality
 */
export function downsampleImage(data: TextureData, scale: number): TextureData {
  const { width, height, data: input } = data
  const newWidth = Math.max(1, Math.floor(width / scale))
  const newHeight = Math.max(1, Math.floor(height / scale))

  const output: Uint8ClampedArray = new Uint8ClampedArray(newWidth * newHeight * 4)

  for (let y = 0; y < newHeight; y++) {
    for (let x = 0; x < newWidth; x++) {
      // Sample the corresponding area from original image
      const srcX = Math.min(x * scale, width - 1)
      const srcY = Math.min(y * scale, height - 1)
      const srcIdx = (srcY * width + srcX) * 4
      const dstIdx = (y * newWidth + x) * 4

      output[dstIdx] = input[srcIdx]
      output[dstIdx + 1] = input[srcIdx + 1]
      output[dstIdx + 2] = input[srcIdx + 2]
      output[dstIdx + 3] = input[srcIdx + 3]
    }
  }

  return {
    width: newWidth,
    height: newHeight,
    data: output
  }
}

/**
 * Calculate overall luminance of image data
 */
export function calculateLuminanceAverage(texture: TextureData): number {
  let totalLuminance = 0
  const pixelCount = Math.min(texture.width * texture.height, 10000)
  let count = 0

  for (let i = 0; i < texture.data.length; i += 4) {
    if (count >= pixelCount) break
    const r = texture.data[i]
    const g = texture.data[i + 1]
    const b = texture.data[i + 2]
    const luminance = 0.299 * r + 0.587 * g + 0.114 * b
    totalLuminance += luminance
    count++
  }

  return count > 0 ? totalLuminance / count : 128
}

/**
 * Sample particles from image based on luminance threshold
 * Returns array of particle coordinates and properties
 */
export function sampleParticlesFromLuminance(
  texture: TextureData,
  particleCount: number,
  pixelDensity: number = 1
): { particles: ParticleData[]; samplingData: { positions: number[][]; luminances: number[] } } {
  const { width, height, data } = texture
  const count = Math.max(1, Math.round(particleCount))
  const density = Math.max(0.1, pixelDensity)
  const fit = 2.6 / Math.max(width, height)
  const luminances = new Float32Array(width * height)
  const gradients = new Float32Array(width * height)

  for (let i = 0; i < luminances.length; i++) {
    luminances[i] = (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) / 255
  }

  // Sobel magnitude: detail is measured from the source, never after coordinate remapping.
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x
      const gx =
        -luminances[i - width - 1] + luminances[i - width + 1]
        -2 * luminances[i - 1] + 2 * luminances[i + 1]
        -luminances[i + width - 1] + luminances[i + width + 1]
      const gy =
        -luminances[i - width - 1] - 2 * luminances[i - width] - luminances[i - width + 1]
        +luminances[i + width - 1] + 2 * luminances[i + width] + luminances[i + width + 1]
      gradients[i] = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 0.55)
    }
  }

  const selected = new Set<number>()
  const aspect = width / height
  const columns = Math.max(1, Math.floor(Math.sqrt(count * aspect)))
  const rows = Math.max(1, Math.ceil(count / columns))

  // Coarse-to-medium halftone grid: this is the structural backbone for every portrait.
  // Small deterministic jitter avoids a rigid checkerboard while retaining exact source geometry.
  const gridCount = Math.floor(count * 0.72)
  for (let i = 0; i < gridCount; i++) {
    const column = i % columns
    const row = Math.floor(i / columns)
    const jitterX = (((i * 43) % 19) - 9) / 38
    const jitterY = (((i * 67) % 17) - 8) / 34
    const u = (column + 0.5 + jitterX) / columns
    const v = (row + 0.5 + jitterY) / rows
    const sourceX = Math.min(width - 1, Math.max(0, Math.floor(u * width)))
    const sourceY = Math.min(height - 1, Math.max(0, Math.floor(v * height)))
    selected.add(sourceY * width + sourceX)
  }

  // Fine detail points prefer high Sobel magnitude, but are sampled from exact pixels.
  const candidates: number[] = []
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const index = y * width + x
      const nx = x / width
      const ny = y / height
      const faceEllipse = Math.pow((nx - 0.5) / 0.36, 2) + Math.pow((ny - 0.46) / 0.48, 2)
      const fallbackFacePrior = faceEllipse < 1 ? 1.35 : 0.55
      if (gradients[index] > 0.075 || (fallbackFacePrior > 1 && ((x + y * 3) & 7) === 0)) {
        candidates.push(index)
      }
    }
  }

  candidates.sort((a, b) => {
    const ax = a % width
    const ay = Math.floor(a / width)
    const bx = b % width
    const by = Math.floor(b / width)
    const faceA = Math.pow((ax / width - 0.5) / 0.36, 2) + Math.pow((ay / height - 0.46) / 0.48, 2)
    const faceB = Math.pow((bx / width - 0.5) / 0.36, 2) + Math.pow((by / height - 0.46) / 0.48, 2)
    const scoreA = gradients[a] * 3.5 + luminances[a] * 0.08 + (faceA < 1 ? 0.35 : 0)
    const scoreB = gradients[b] * 3.5 + luminances[b] * 0.08 + (faceB < 1 ? 0.35 : 0)
    return scoreB - scoreA
  })

  let candidateIndex = 0
  while (selected.size < count && candidateIndex < candidates.length) {
    selected.add(candidates[candidateIndex++])
  }

  // Fill only if an exceptionally small/low-detail source cannot supply enough candidates.
  let fallback = 0
  while (selected.size < count && fallback < width * height) {
    selected.add(fallback++)
  }

  const particles: ParticleData[] = Array.from(selected).slice(0, count).map((sampleIndex, i) => {
    const sourceX = sampleIndex % width
    const sourceY = Math.floor(sampleIndex / width)
    const pixelIndex = sampleIndex * 4
    const red = data[pixelIndex] ?? 255
    const green = data[pixelIndex + 1] ?? 255
    const blue = data[pixelIndex + 2] ?? 255
    const alpha = (data[pixelIndex + 3] ?? 255) / 255
    const luminance = luminances[sampleIndex]
    const u = (sourceX + 0.5) / width
    const v = (sourceY + 0.5) / height
    const x = (u - 0.5) * 2 * fit * width
    const y = (0.5 - v) * 2 * fit * height
    const z = (luminance - 0.5) * 0.22 / density
    return {
      id: i,
      x,
      y,
      z,
      targetX: x,
      targetY: y,
      targetZ: z,
      r: red,
      g: green,
      b: blue,
      a: alpha,
      size: gradients[sampleIndex] > 0.18 ? 0.72 : 1.02,
      opacity: Math.max(0.18, alpha),
      brightness: luminance,
      speed: 0.5 + ((i * 13) % 100) / 100,
      offset: (i / count) * Math.PI * 2
    }
  })

  return {
    particles,
    samplingData: {
      positions: particles.map(p => [p.targetX, p.targetY]),
      luminances: particles.map(p => p.brightness)
    }
  }
}
