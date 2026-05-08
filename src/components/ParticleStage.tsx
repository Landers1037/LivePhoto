import { useEffect, useMemo, useRef, useState } from 'react'
import { Application as PixiApp, Container as PixiContainer, Sprite as PixiSprite, Texture } from 'pixi.js'
import { GlowFilter } from '@pixi/filter-glow'
import { createNoise2D } from 'simplex-noise'
import { Button } from '@nextui-org/react'
import type { ParticleConfig, ParticleData, ParticleShape } from '../types'
import { sampleImageToParticles } from '../utils/imageSampling'
import { saveImageBlob, loadImageBlob, clearImageBlob, saveAllState } from '../utils/storage'

function useShapeTexture(shape: ParticleShape, sizePx: number) {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = sizePx
    c.height = sizePx
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.clearRect(0, 0, sizePx, sizePx)
    if (shape === 'circle') {
      ctx.beginPath()
      ctx.arc(sizePx / 2, sizePx / 2, sizePx / 2, 0, Math.PI * 2)
      ctx.fill()
    } else if (shape === 'square') {
      ctx.fillRect(0, 0, sizePx, sizePx)
    } else {
      ctx.beginPath()
      ctx.moveTo(sizePx / 2, 0)
      ctx.lineTo(sizePx, sizePx)
      ctx.lineTo(0, sizePx)
      ctx.closePath()
      ctx.fill()
    }
    return Texture.from(c)
  }, [shape, sizePx])
}

export function ParticleStage({ cfg }: { cfg: ParticleConfig }) {
  const [textureSize, setTextureSize] = useState(8)
  const [hasImage, setHasImage] = useState(false)
  const [pixiReady, setPixiReady] = useState(false)
  const noise2D = useMemo(() => createNoise2D(), [])

  const rootRef = useRef<HTMLDivElement | null>(null)
  const appRef = useRef<PixiApp | null>(null)
  const containerRef = useRef<PixiContainer | null>(null)
  const spritesRef = useRef<PixiSprite[]>([])
  const particlesRef = useRef<ParticleData[]>([])
  const glowRef = useRef<GlowFilter | null>(null)
  const lastBlobRef = useRef<Blob | null>(null)
  const cfgRef = useRef<ParticleConfig>(cfg)
  const scatterCenter = useRef<{ x: number; y: number } | null>(null)
  const scatterStrength = useRef(0)
  const recover = useRef(1)
  const inputRef = useRef<HTMLInputElement>(null)

  

  useEffect(() => {
    let mounted = true
    const onMove = (e: PointerEvent) => {
      scatterCenter.current = { x: e.clientX, y: e.clientY }
      scatterStrength.current = 1
      recover.current = 0
    }
    const onLeave = () => {
      scatterCenter.current = null
      scatterStrength.current = 0
      recover.current = 1
    }
    const onClear = async () => {
      await clearImageBlob()
      lastBlobRef.current = null
      particlesRef.current = []
      setHasImage(false)
      const c = containerRef.current
      if (c) c.removeChildren()
    }
    const onSave = async () => {
      const b = lastBlobRef.current
      await saveAllState(cfgRef.current, b ?? null)
    }
    const onUpload = () => inputRef.current?.click()
    const setup = async () => {
      const app = new PixiApp()
      await app.init({ resizeTo: window, backgroundAlpha: 0 })
      if (!mounted) return
      appRef.current = app
      const container = new PixiContainer()
      containerRef.current = container
      app.stage.addChild(container)
      if (rootRef.current) rootRef.current.appendChild(app.canvas)
      
      setPixiReady(true)

      const tick = () => {
        const sc = scatterCenter.current
        const sStrength = scatterStrength.current
        const rWeight = recover.current
        const cfgSize = cfgRef.current.size
        const jitterAmp = cfgRef.current.jitterAmplitude
        const arr = particlesRef.current
        for (let i = 0; i < arr.length; i++) {
          const p = arr[i]
          const jx = jitterAmp > 0 ? jitterAmp * noise2D(p.homeX * 0.01, performance.now() * 0.001) : 0
          const jy = jitterAmp > 0 ? jitterAmp * noise2D(p.homeY * 0.01, performance.now() * 0.001 + 10) : 0
          let sx = 0, sy = 0
          if (sc) {
            const dx = p.homeX - sc.x
            const dy = p.homeY - sc.y
            const dist = Math.sqrt(dx * dx + dy * dy)
            const radius = 120
            if (dist < radius) {
              const k = (1 - dist / radius) * sStrength
              const nx = dx / (dist || 1)
              const ny = dy / (dist || 1)
              sx = nx * 30 * k
              sy = ny * 30 * k
            }
          }
          const targetX = p.homeX + jx * (1 - rWeight) + sx
          const targetY = p.homeY + jy * (1 - rWeight) + sy
          p.x += (targetX - p.x) * 0.2
          p.y += (targetY - p.y) * 0.2
          const spr = spritesRef.current[i]
          if (spr) {
            spr.x = p.x
            spr.y = p.y
            spr.scale.set(cfgSize)
          }
        }
      }
      app.ticker.add(tick)

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerleave', onLeave)
      window.addEventListener('clear-image', onClear)
      window.addEventListener('save-image', onSave)
      window.addEventListener('upload-image', onUpload)
    }
    setup()
    return () => {
      mounted = false
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('clear-image', onClear)
      window.removeEventListener('save-image', onSave)
      window.removeEventListener('upload-image', onUpload)
      appRef.current?.destroy(true)
      appRef.current = null
      containerRef.current = null
      spritesRef.current = []
      particlesRef.current = []
      setPixiReady(false)
    }
  }, [])

  useEffect(() => {
    setTextureSize(Math.max(4, Math.round(8 * cfg.size)))
  }, [cfg.size])

  useEffect(() => { cfgRef.current = cfg }, [cfg])

  useEffect(() => {
    const c = containerRef.current
    if (!c) return
    if (cfg.glowEnabled) {
      const f = new GlowFilter({ distance: cfg.glowStrength, outerStrength: cfg.glowStrength, innerStrength: 0.5 })
      glowRef.current = f
      c.filters = [f as any]
    } else {
      glowRef.current = null
      c.filters = []
    }
  }, [cfg.glowEnabled, cfg.glowStrength])

  const shapeTexture = useShapeTexture(cfg.shape, textureSize)

  // Helper to rebuild sprites
  const rebuildSprites = () => {
    const c = containerRef.current
    if (!c) return
    c.removeChildren()
    const ps = particlesRef.current
    const sprArr: PixiSprite[] = []
    // Use ref current to get latest config for size, but texture is from prop
    const size = cfgRef.current.size 
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i]
      const spr = new PixiSprite(shapeTexture)
      spr.anchor.set(0.5)
      spr.tint = p.color
      spr.x = p.x
      spr.y = p.y
      spr.scale.set(size)
      sprArr.push(spr)
      c.addChild(spr)
    }
    spritesRef.current = sprArr
  }

  useEffect(() => {
    const arr = spritesRef.current
    for (let i = 0; i < arr.length; i++) {
      arr[i].texture = shapeTexture
    }
  }, [shapeTexture])

  const onFileChange = async (file: File) => {
    setHasImage(true)
    const w = window.innerWidth
    const h = window.innerHeight
    // Use latest config
    const ps = await sampleImageToParticles(file, w, h, cfgRef.current)
    particlesRef.current = ps
    lastBlobRef.current = file
    await saveImageBlob(file)
    rebuildSprites()
  }

  // Initial Load
  useEffect(() => {
    (async () => {
      try {
        const blob = await loadImageBlob()
        if (!blob) {
          setHasImage(false)
          return
        }
        setHasImage(true)
        lastBlobRef.current = blob
        const w = window.innerWidth
        const h = window.innerHeight
        const file = new File([blob], 'cached', { type: blob.type })
        // Use cfgRef.current to ensure we use the latest config if it updated during load
        const ps = await sampleImageToParticles(file, w, h, cfgRef.current)
        particlesRef.current = ps
        
        // If pixi is already ready, we can render. 
        // If not, we rely on the pixiReady effect or just wait?
        // Actually, better to have a dedicated effect that syncs particlesRef -> sprites
        if (containerRef.current) {
           rebuildSprites()
        }
      } catch (err: any) {
        console.error('Failed to load image from storage', err)
        setHasImage(false)
        window.dispatchEvent(new CustomEvent('notify', { detail: { type: 'error', text: '加载缓存图片失败' } }))
      }
    })()
  }, [])

  // Sync when Pixi becomes ready
  useEffect(() => {
    if (pixiReady && particlesRef.current.length > 0 && spritesRef.current.length === 0) {
      rebuildSprites()
    }
  }, [pixiReady])

  // Listen for window resize to re-sample particles
  useEffect(() => {
    let timer: any
    const onResize = () => {
      clearTimeout(timer)
      timer = setTimeout(async () => {
        const blob = lastBlobRef.current
        if (!blob) return
        const w = window.innerWidth
        const h = window.innerHeight
        const file = new File([blob], 'cached', { type: blob.type })
        const ps = await sampleImageToParticles(file, w, h, cfgRef.current)
        particlesRef.current = ps
        rebuildSprites()
      }, 300)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [shapeTexture]) 

  // Re-generate when density changes
  useEffect(() => {
    (async () => {
      const blob = lastBlobRef.current
      if (!blob) return
      const w = window.innerWidth
      const h = window.innerHeight
      const file = new File([blob], 'cached', { type: blob.type })
      const ps = await sampleImageToParticles(file, w, h, cfg)
      particlesRef.current = ps
      rebuildSprites()
    })()
  }, [cfg.density])

  return (
    <div 
      ref={rootRef} 
      className="w-full h-full relative overflow-hidden transition-colors duration-500"
      style={{ backgroundColor: cfg.backgroundColor || '#000' }}
    >
      {/* Grid Lines */}
      {cfg.showGrid && (
        <div 
          className="absolute inset-0 pointer-events-none" 
          style={{
            backgroundImage: `linear-gradient(to right, rgba(255,255,255,0.1) 1px, transparent 1px),
                              linear-gradient(to bottom, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '50px 50px'
          }}
        />
      )}

      {/* Upload Prompt */}
      {!hasImage && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="pointer-events-auto bg-black/50 p-8 rounded-xl backdrop-blur-sm border border-white/10 flex flex-col items-center gap-4">
            <div className="text-white text-xl font-bold">暂无图片</div>
            <div className="text-gray-400 text-sm">请上传一张图片以开始体验粒子效果</div>
            <Button onPress={() => inputRef.current?.click()} color="primary" size="lg" className="cursor-pointer font-bold shadow-lg">
              上传图片
            </Button>
          </div>
        </div>
      )}

      <input
        type="file"
        accept="image/*"
        className="hidden"
        ref={inputRef}
        id="__file_input__"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onFileChange(f)
        }}
      />
    </div>
  )
}
