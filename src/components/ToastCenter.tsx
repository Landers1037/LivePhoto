import { useEffect, useState } from 'react'
import { Alert } from '@nextui-org/react'
import { AnimatePresence, motion } from 'framer-motion'

type Msg = { id: number; type: 'success'|'error'; text: string }

export function ToastCenter() {
  const [list, setList] = useState<Msg[]>([])
  useEffect(() => {
    let idSeed = 1
    const onNotify = (e: any) => {
      const { type, text } = e.detail || {}
      const id = idSeed++
      setList((prev) => [...prev, { id, type, text }])
      setTimeout(() => {
        setList((prev) => prev.filter((m) => m.id !== id))
      }, 3000)
    }
    window.addEventListener('notify', onNotify)
    return () => {
      window.removeEventListener('notify', onNotify)
    }
  }, [])

  return (
    <div className="pointer-events-none fixed top-4 right-4 flex flex-col gap-2 z-50">
      <AnimatePresence>
        {list.map((m) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}>
            <div className="pointer-events-auto">
              <Alert color={m.type === 'success' ? 'success' : 'danger'} title={m.text} />
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
