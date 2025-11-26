'use client'

import { useState, useEffect } from 'react'
import { EnvelopeEvent } from '@/types/envelopes'

interface Props {
  envelope: EnvelopeEvent
  onClose: () => void
  onAction: (envelope: EnvelopeEvent) => void
}

// Pre-generated static particle positions
const PARTICLES = [
  { id: 0, left: 12, top: 45, delay: 0.2, duration: 1.5 },
  { id: 1, left: 87, top: 23, delay: 1.1, duration: 2.3 },
  { id: 2, left: 34, top: 78, delay: 0.5, duration: 1.8 },
  { id: 3, left: 56, top: 12, delay: 1.8, duration: 2.1 },
  { id: 4, left: 91, top: 67, delay: 0.3, duration: 1.4 },
  { id: 5, left: 23, top: 89, delay: 1.4, duration: 2.5 },
  { id: 6, left: 67, top: 34, delay: 0.8, duration: 1.9 },
  { id: 7, left: 45, top: 56, delay: 1.6, duration: 2.2 },
  { id: 8, left: 78, top: 91, delay: 0.1, duration: 1.6 },
  { id: 9, left: 8, top: 15, delay: 1.9, duration: 2.4 },
  { id: 10, left: 52, top: 82, delay: 0.7, duration: 1.7 },
  { id: 11, left: 95, top: 48, delay: 1.2, duration: 2.0 },
  { id: 12, left: 29, top: 5, delay: 0.4, duration: 1.3 },
  { id: 13, left: 61, top: 71, delay: 1.5, duration: 2.6 },
  { id: 14, left: 18, top: 38, delay: 0.9, duration: 1.2 },
  { id: 15, left: 83, top: 94, delay: 1.7, duration: 2.8 },
  { id: 16, left: 41, top: 27, delay: 0.6, duration: 1.1 },
  { id: 17, left: 74, top: 59, delay: 1.3, duration: 2.7 },
  { id: 18, left: 6, top: 73, delay: 0.0, duration: 1.5 },
  { id: 19, left: 49, top: 8, delay: 1.0, duration: 2.9 }
]

export default function EnvelopeEventModal({ envelope, onClose, onAction }: Props) {
  const [stage, setStage] = useState<'appear' | 'opening' | 'revealed'>('appear')

  useEffect(() => {
    const timer1 = setTimeout(() => setStage('opening'), 1000)
    const timer2 = setTimeout(() => setStage('revealed'), 2000)
    
    return () => {
      clearTimeout(timer1)
      clearTimeout(timer2)
    }
  }, [])

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="relative">
        {/* Floating particles */}
        <div className="absolute inset-0 -m-20">
          {PARTICLES.map((particle) => (
            <div
              key={particle.id}
              className="absolute w-2 h-2 bg-yellow-400/60 rounded-full animate-ping"
              style={{
                left: `${particle.left}%`,
                top: `${particle.top}%`,
                animationDelay: `${particle.delay}s`,
                animationDuration: `${particle.duration}s`
              }}
            />
          ))}
        </div>

        {/* Envelope */}
        <div className={`relative transition-all duration-700 ${
          stage === 'appear' ? 'scale-0 rotate-180' : 
          stage === 'opening' ? 'scale-110' : 'scale-100'
        }`}>
          
          {stage !== 'revealed' ? (
            <div className="w-72 h-48 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-orange-500/50 animate-bounce">
              <span className="text-8xl">✉️</span>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-white font-bold text-xl animate-pulse">
                  {stage === 'appear' ? '🎁 A wild envelope appears!' : 'Opening...'}
                </span>
              </div>
            </div>
          ) : (
            <div className="w-80 bg-[#1a1a1a] border-2 border-amber-400/50 rounded-3xl p-8 text-center shadow-2xl shadow-amber-500/20">
              <div className="text-6xl mb-4 animate-bounce">{envelope.icon}</div>
              <h2 className="text-2xl font-bold text-amber-400 mb-2">{envelope.name}</h2>
              <p className="text-white/70 mb-6">{envelope.description}</p>
              
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 py-3 bg-white/10 border border-white/20 rounded-xl hover:bg-white/20 transition-colors"
                >
                  Dismiss
                </button>
                <button
                  onClick={() => onAction(envelope)}
                  className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-orange-500 rounded-xl font-semibold hover:opacity-90 transition-opacity"
                >
                  Activate!
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}