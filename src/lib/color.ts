export interface CoverPalette {
  accent: string
  accentSoft: string
  accentBorder: string
  tint: string
  isLightAccent: boolean
}

const DEFAULT_PALETTE: CoverPalette = {
  accent: '#e8957e',
  accentSoft: 'rgba(232, 149, 126, 0.14)',
  accentBorder: 'rgba(232, 149, 126, 0.42)',
  tint: 'rgba(232, 149, 126, 0.16)',
  isLightAccent: true,
}

const paletteCache = new Map<string, CoverPalette>()

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return [h / 6, s, l]
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255)
    return [v, v, v]
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const hue2rgb = (t: number) => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  return [Math.round(hue2rgb(h + 1 / 3) * 255), Math.round(hue2rgb(h) * 255), Math.round(hue2rgb(h - 1 / 3) * 255)]
}

export async function extractCoverPalette(src: string | null | undefined): Promise<CoverPalette> {
  if (!src) return DEFAULT_PALETTE
  const cached = paletteCache.get(src)
  if (cached) return cached

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.crossOrigin = 'anonymous'
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Image load failed'))
      el.src = src
    })

    const size = 24
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return DEFAULT_PALETTE

    ctx.drawImage(img, 0, 0, size, size)
    const { data } = ctx.getImageData(0, 0, size, size)

    let bestScore = -1
    let bestH = 0
    let bestS = 0
    let bestL = 0.65

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue
      const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2])
      if (l < 0.12 || l > 0.92) continue
      // Prefer vibrant colors; penalize near-grayscale
      const score = s * (1 - Math.abs(l - 0.55))
      if (score > bestScore) {
        bestScore = score
        bestH = h
        bestS = s
        bestL = l
      }
    }

    // Monochrome / B&W cover fallback -> crisp silver-white accent
    const finalS = bestScore < 0.08 ? 0 : Math.min(0.85, Math.max(0.45, bestS))
    const finalL = bestScore < 0.08 ? 0.84 : Math.min(0.76, Math.max(0.58, bestL))
    const [r, g, b] = hslToRgb(bestH, finalS, finalL)

    const palette: CoverPalette = {
      accent: `rgb(${r}, ${g}, ${b})`,
      accentSoft: `rgba(${r}, ${g}, ${b}, 0.16)`,
      accentBorder: `rgba(${r}, ${g}, ${b}, 0.45)`,
      tint: `rgba(${r}, ${g}, ${b}, 0.2)`,
      isLightAccent: finalL >= 0.52,
    }
    paletteCache.set(src, palette)
    return palette
  } catch {
    return DEFAULT_PALETTE
  }
}
