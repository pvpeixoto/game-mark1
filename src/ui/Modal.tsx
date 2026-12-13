// Janela sobreposta usada pelos painéis.
import { motion } from 'framer-motion'
import { useEffect, type ReactNode } from 'react'

export function Modal({ title, onClose, children, wide = false, tone = 'forge' }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; tone?: 'forge' | 'holo' }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <motion.div className="fixed inset-0 z-40 flex items-center justify-center p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <motion.div initial={{ scale: 0.97, y: 10 }} animate={{ scale: 1, y: 0 }} className={`panel ${tone === 'holo' ? 'holo' : ''} relative flex max-h-full w-full flex-col ${wide ? 'max-w-6xl h-[86vh]' : 'max-w-3xl'}`}>
        <div className="flex items-center border-b border-white/5 px-4 py-2.5">
          <span className="panel-title !text-steel-100 !text-[13px]">{title}</span>
          <button className="btn ml-auto !py-0.5" onClick={onClose}>
            fechar · esc
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto">{children}</div>
      </motion.div>
    </motion.div>
  )
}
