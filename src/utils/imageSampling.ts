import type { ParticleConfig, ParticleData } from '../types'

/**
 * 将上传图片采样为粒子数据
 */
export async function sampleImageToParticles(file: File, screenW: number, screenH: number, cfg: ParticleConfig, maxParticles = 50000): Promise<ParticleData[]> {
  const imgUrl = URL.createObjectURL(file)
  const img = await loadImage(imgUrl)

  const { canvas, ctx } = createCanvas()
  // 计算等比缩放以适配屏幕
  const scale = Math.min(screenW / img.width, screenH / img.height)
  const drawW = Math.floor(img.width * scale)
  const drawH = Math.floor(img.height * scale)
  const offsetX = Math.floor((screenW - drawW) / 2)
  const offsetY = Math.floor((screenH - drawH) / 2)

  canvas.width = screenW
  canvas.height = screenH
  ctx.clearRect(0, 0, screenW, screenH)
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH)

  const baseStep = Math.max(1, Math.floor(10 - cfg.density))
  const capStep = Math.max(1, Math.ceil(Math.sqrt((drawW * drawH) / maxParticles)))
  const step = Math.max(2, Math.max(baseStep, capStep))
  const particles: ParticleData[] = []

  const imageData = ctx.getImageData(offsetX, offsetY, drawW, drawH)
  const { data, width } = imageData

  // 遍历按步长采样
  for (let y = 0; y < drawH; y += step) {
    for (let x = 0; x < drawW; x += step) {
      const ix = (y * width + x) * 4
      const r = data[ix]
      const g = data[ix + 1]
      const b = data[ix + 2]
      const a = data[ix + 3]
      if (a < 16) continue // 透明像素跳过
      const color = (r << 16) | (g << 8) | b
      particles.push({
        homeX: offsetX + x,
        homeY: offsetY + y,
        x: offsetX + x,
        y: offsetY + y,
        color,
        scale: cfg.size,
      })
      if (particles.length >= maxParticles) break
    }
    if (particles.length >= maxParticles) break
  }

  URL.revokeObjectURL(imgUrl)
  return particles
}

/**
 * 加载图片
 */
async function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = url
  })
}

/**
 * 创建临时 Canvas
 */
function createCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  return { canvas, ctx }
}
