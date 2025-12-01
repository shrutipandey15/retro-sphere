'use client'

import { useState, useEffect } from 'react'
import { EnvelopeEvent } from '@/types/envelopes'
import confetti from 'canvas-confetti'
import { 
  Mail, 
  MailOpen, 
  Flame, 
  Crown, 
  Mic, 
  ArrowLeftRight, 
  Clock, 
  Smile, 
  HelpCircle, 
  Target, 
  Sparkles,
  LucideIcon
} from 'lucide-react'

interface Props {
  envelope: EnvelopeEvent
  onClose: () => void
  onAction: (envelope: EnvelopeEvent) => void
}

const ICON_MAP: Record<string, LucideIcon> = {
  'hot-seat': Flame,
  'swap-host': Crown,
  'everyone-answers': Mic,
  'reverse-order': ArrowLeftRight,
  'bonus-time': Clock,
  'emoji-only': Smile,
  'swap-question': HelpCircle,
  'pick-someone': Target
}

export default function EnvelopeEventModal({ envelope, onClose, onAction }: Props) {
  const [stage, setStage] = useState<'appear' | 'opening' | 'revealed'>('appear')

  const EventIcon = ICON_MAP[envelope.action] || Sparkles

  useEffect(() => {
    const timer1 = setTimeout(() => {
      setStage('opening')
    }, 1000)

    const timer2 = setTimeout(() => {
      setStage('revealed')
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#fbbf24', '#f59e0b', '#b45309'],
        zIndex: 9999
      });
    }, 2000)
    
    return () => {
      clearTimeout(timer1)
      clearTimeout(timer2)
    }
  }, [])

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className={`relative transition-all duration-700 ease-out ${
        stage === 'appear' ? 'scale-0 rotate-180 opacity-0' : 
        stage === 'opening' ? 'scale-110 opacity-100' : 'scale-100 opacity-100'
      }`}>
        
        {stage !== 'revealed' ? (
          <div className="w-72 h-48 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-[0_0_50px_rgba(245,158,11,0.5)] animate-bounce relative group">
            
            <div className="text-white drop-shadow-lg transition-transform duration-300">
              {stage === 'appear' ? (
                <Mail size={80} strokeWidth={1.5} />
              ) : (
                <MailOpen size={80} strokeWidth={1.5} className="animate-pulse" />
              )}
            </div>

            <div className="absolute -bottom-12 flex items-center justify-center w-full">
              <span className="text-white/80 font-bold text-lg animate-pulse tracking-widest uppercase">
                {stage === 'appear' ? 'Envelope Found' : 'Opening...'}
              </span>
            </div>
          </div>
        ) : (
          <div className="w-80 bg-[#1a1a1a] border-2 border-amber-400/50 rounded-3xl p-8 text-center shadow-[0_0_60px_rgba(245,158,11,0.3)] animate-slide-down">
            
            <div className="mb-6 flex justify-center">
              <div className="p-4 bg-amber-500/20 rounded-full ring-2 ring-amber-500/50 animate-bounce">
                <EventIcon size={48} className="text-amber-400" />
              </div>
            </div>

            <h2 className="text-2xl font-bold text-white mb-2">{envelope.name}</h2>
            <p className="text-white/60 mb-8 leading-relaxed">{envelope.description}</p>
            
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 py-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors font-medium text-white/60 hover:text-white"
              >
                Dismiss
              </button>
              <button
                onClick={() => onAction(envelope)}
                className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-orange-500 rounded-xl font-bold text-black hover:opacity-90 transition-opacity shadow-lg"
              >
                Activate
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}