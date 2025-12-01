'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { Clock, AlarmClock, X } from 'lucide-react'

interface Props {
  roomId: string
  timerSeconds: number | null
  timerStartedAt: string | null
  isModerator: boolean
}

const PRESET_TIMES = [
  { label: '2m', seconds: 120 },
  { label: '5m', seconds: 300 },
  { label: '10m', seconds: 600 }
]

export default function Timer({ roomId, timerSeconds, timerStartedAt, isModerator }: Props) {
  const [timeLeft, setTimeLeft] = useState<number | null>(null)
  const [isExpired, setIsExpired] = useState(false)

  const calculateTimeLeft = useCallback(() => {
    if (!timerSeconds || !timerStartedAt) return null
    
    const startTime = new Date(timerStartedAt).getTime()
    const now = Date.now()
    const elapsed = Math.floor((now - startTime) / 1000)
    const remaining = timerSeconds - elapsed
    
    return Math.max(0, remaining)
  }, [timerSeconds, timerStartedAt])

  useEffect(() => {
    const updateTimer = () => {
      const remaining = calculateTimeLeft()
      setTimeLeft(remaining)
      
      if (remaining === 0 && timerStartedAt) {
        setIsExpired(true)
      } else {
        setIsExpired(false)
      }
    }

    updateTimer()
    const interval = setInterval(updateTimer, 1000)
    
    return () => clearInterval(interval)
  }, [calculateTimeLeft, timerStartedAt])

  const startTimer = async (seconds: number) => {
    await supabase.from('rooms').update({
      timer_seconds: seconds,
      timer_started_at: new Date().toISOString()
    }).eq('id', roomId)
    setIsExpired(false)
  }

  const stopTimer = async () => {
    await supabase.from('rooms').update({
      timer_seconds: null,
      timer_started_at: null
    }).eq('id', roomId)
    setIsExpired(false)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // No active timer
  if (timeLeft === null) {
    if (!isModerator) return null
    
    return (
      <div className="flex items-center gap-2">
        <span className="text-sm text-white/40 flex items-center gap-1">
          <Clock size={14} /> Timer:
        </span>
        {PRESET_TIMES.map((preset) => (
          <button
            key={preset.label}
            onClick={() => startTimer(preset.seconds)}
            className="px-3 py-1.5 text-xs bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors"
          >
            {preset.label}
          </button>
        ))}
      </div>
    )
  }

  // Active timer
  return (
    <div className={`flex items-center gap-3 px-4 py-2 rounded-full border transition-all ${
      isExpired 
        ? 'bg-red-500/20 border-red-500/50 animate-pulse' 
        : timeLeft <= 30 
          ? 'bg-amber-500/20 border-amber-500/50' 
          : 'bg-white/5 border-white/10'
    }`}>
      <div className={`flex items-center gap-2 text-lg font-mono font-bold ${
        isExpired ? 'text-red-400' : timeLeft <= 30 ? 'text-amber-400' : 'text-white'
      }`}>
        {isExpired ? (
          <>
            <AlarmClock size={20} className="animate-bounce" />
            <span>Time&apos;s up!</span>
          </>
        ) : (
          <>
            <Clock size={20} className={timeLeft <= 30 ? 'animate-pulse' : ''} />
            <span>{formatTime(timeLeft)}</span>
          </>
        )}
      </div>
      
      {isModerator && (
        <button
          onClick={stopTimer}
          className="ml-1 p-1 text-white/40 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          title="Stop Timer"
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}