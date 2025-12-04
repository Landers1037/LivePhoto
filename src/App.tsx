import { useState, useEffect } from 'react'
import { ParticleStage } from './components/ParticleStage'
import { Controls } from './components/Controls'
import { ToastCenter } from './components/ToastCenter'
import type { ParticleConfig } from './types'
import { loadConfig, saveConfig } from './utils/storage'

function App() {
  const [cfg, setCfg] = useState<ParticleConfig>({
    density: 6,
    size: 1,
    glowEnabled: true,
    glowStrength: 2,
    jitterAmplitude: 2,
    shape: 'circle',
    backgroundColor: '#000000',
    showGrid: false,
  })

  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    (async () => {
      try {
        const c = await loadConfig()
        if (c) setCfg(prev => ({ ...prev, ...c }))
      } catch (e) {
        console.error('Failed to load config', e)
      } finally {
        setLoaded(true)
      }
    })()
  }, [])

  useEffect(() => {
    if (loaded) {
      saveConfig(cfg)
    }
  }, [cfg, loaded])

  return (
    <div className="w-full h-full relative">
      <ParticleStage cfg={cfg} />
      <Controls
        cfg={cfg}
        onChange={(next) => setCfg(prev => ({ ...prev, ...next }))}
        onClear={() => window.dispatchEvent(new CustomEvent('clear-image'))}
        onSave={() => {
          saveConfig(cfg)
          window.dispatchEvent(new CustomEvent('save-image'))
        }}
      />
      <ToastCenter />
    </div>
  )
}

export default App
