'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Participant } from '@/types'
import { Smile, Eye, EyeOff } from 'lucide-react'

interface Props {
  roomId: string
  oderId: string
  participants: Participant[]
  currentMood: string | null
  showResults: boolean
  isModerator: boolean
}

const MOODS = [
  { emoji: '😄', label: 'Great', color: 'from-green-400 to-emerald-500' },
  { emoji: '🙂', label: 'Good', color: 'from-blue-400 to-cyan-500' },
  { emoji: '😐', label: 'Meh', color: 'from-yellow-400 to-amber-500' },
  { emoji: '😩', label: 'Tired', color: 'from-orange-400 to-red-500' },
  { emoji: '😡', label: 'Frustrated', color: 'from-red-500 to-pink-600' },
  { emoji: '🤡', label: 'Clowning', color: 'from-pink-400 to-purple-500' },
  { emoji: '🤖', label: 'Robotic', color: 'from-gray-400 to-slate-500' }
]

export default function MoodSelector({ roomId, oderId, participants, currentMood, showResults, isModerator }: Props) {
  const [isExpanded, setIsExpanded] = useState(!currentMood)

  const selectMood = async (emoji: string) => {
    await supabase
      .from('participants')
      .update({ mood: emoji })
      .eq('room_id', roomId)
      .eq('user_id', oderId)
  }

  const toggleResults = async () => {
    await supabase
      .from('rooms')
      .update({ show_mood_results: !showResults })
      .eq('id', roomId)
  }

  const moodCounts = MOODS.map(mood => ({
    ...mood,
    count: participants.filter(p => p.mood === mood.emoji).length
  })).filter(m => m.count > 0).sort((a, b) => b.count - a.count)

  const totalMoods = participants.filter(p => p.mood).length
  const waitingCount = participants.length - totalMoods

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between p-4 bg-white/[0.03] border border-white/10 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-500/20 rounded-lg">
            <Smile className="text-purple-400" size={20} />
          </div>
          <div>
            <p className="text-sm font-medium">Team Mood</p>
            <p className="text-xs text-white/40">
              {totalMoods}/{participants.length} voted
              {waitingCount > 0 && ` · ${waitingCount} waiting`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {currentMood ? (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full hover:bg-white/10 transition-colors"
            >
              <span className="text-xl leading-none">{currentMood}</span>
              <span className="text-xs text-white/40">Your mood</span>
            </button>
          ) : (
            <button
              onClick={() => setIsExpanded(true)}
              className="px-4 py-2 bg-gradient-to-r from-purple-500/20 to-emerald-500/20 border border-purple-500/30 rounded-full text-sm hover:from-purple-500/30 hover:to-emerald-500/30 transition-colors"
            >
              Pick your mood
            </button>
          )}

          {isModerator && (
            <button
              onClick={toggleResults}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs rounded-full transition-colors ${
                showResults
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-white/5 text-white/60 border border-white/10'
              }`}
            >
              {showResults ? (
                <>
                  <Eye size={14} /> Results visible
                </>
              ) : (
                <>
                  <EyeOff size={14} /> Show results
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="mt-3 p-4 bg-white/[0.02] border border-white/10 rounded-2xl animate-slide-down">
          <p className="text-sm text-white/60 mb-3">How are you feeling about this sprint?</p>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((mood) => (
              <button
                key={mood.emoji}
                onClick={() => {
                  selectMood(mood.emoji)
                  setIsExpanded(false)
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all hover:scale-105 ${
                  currentMood === mood.emoji
                    ? `bg-gradient-to-r ${mood.color} border-transparent`
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                }`}
              >
                <span className="text-2xl">{mood.emoji}</span>
                <span className="text-sm">{mood.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {showResults && moodCounts.length > 0 && (
        <div className="mt-3 p-4 bg-white/[0.02] border border-white/10 rounded-2xl animate-slide-down">
          <p className="text-sm text-white/60 mb-3">Team mood breakdown</p>
          <div className="space-y-2">
            {moodCounts.map((mood) => (
              <div key={mood.emoji} className="flex items-center gap-3">
                <span className="text-xl w-8 text-center">{mood.emoji}</span>
                <div className="flex-1 h-6 bg-white/5 rounded-full overflow-hidden relative">
                  <div
                    className={`h-full bg-gradient-to-r ${mood.color} rounded-full transition-all duration-500`}
                    style={{ width: `${(mood.count / participants.length) * 100}%` }}
                  />
                </div>
                <span className="text-sm text-white/60 w-8 text-right font-mono">{mood.count}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t border-white/10">
            <div className="flex flex-wrap gap-2">
              {participants.filter(p => p.mood).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded-full border border-white/5"
                  title={p.display_name}
                >
                  <span className="text-sm">{p.mood}</span>
                  <span className="text-xs text-white/40">{p.display_name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}