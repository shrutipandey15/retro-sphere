'use client'

import { useMemo } from 'react'
import { Room, Card, Participant, ActionItem } from '@/types'
import { TEMPLATES, Template } from '@/types'

interface Props {
  room: Room
  cards: Card[]
  participants: Participant[]
  actionItems: ActionItem[]
  usedEnvelopes: string[]
  onExport: () => void
  onBackToBoard: () => void
}

const QUIPS = [
  "Another retro survived. GG team! 🎮",
  "Sprint complete. Bugs: unknown. Vibes: immaculate. ✨",
  "We came, we retro'd, we conquered. 💪",
  "Retrospective complete. Coffee levels critical. ☕",
  "Team sync achieved. Chaos minimized. 🎯",
  "Sprint reviewed. No developers were harmed. 🛡️",
  "Feedback collected. Improvement loading... ⏳"
]

const CONFETTI_PARTICLES = [
  { id: 0, left: 0, color: '#a855f7', isCircle: true, delay: 0, duration: 3 },
  { id: 1, left: 17, color: '#10b981', isCircle: false, delay: 0.1, duration: 4 },
  { id: 2, left: 34, color: '#f59e0b', isCircle: true, delay: 0.2, duration: 5 },
  { id: 3, left: 51, color: '#ec4899', isCircle: false, delay: 0.3, duration: 3 },
  { id: 4, left: 68, color: '#3b82f6', isCircle: true, delay: 0.4, duration: 4 },
  { id: 5, left: 85, color: '#a855f7', isCircle: false, delay: 0.5, duration: 5 },
  { id: 6, left: 2, color: '#10b981', isCircle: true, delay: 0.6, duration: 3 },
  { id: 7, left: 19, color: '#f59e0b', isCircle: false, delay: 0.7, duration: 4 },
  { id: 8, left: 36, color: '#ec4899', isCircle: true, delay: 0.8, duration: 5 },
  { id: 9, left: 53, color: '#3b82f6', isCircle: false, delay: 0.9, duration: 3 },
  { id: 10, left: 70, color: '#a855f7', isCircle: true, delay: 1.0, duration: 4 },
  { id: 11, left: 87, color: '#10b981', isCircle: false, delay: 1.1, duration: 5 },
  { id: 12, left: 4, color: '#f59e0b', isCircle: true, delay: 1.2, duration: 3 },
  { id: 13, left: 21, color: '#ec4899', isCircle: false, delay: 1.3, duration: 4 },
  { id: 14, left: 38, color: '#3b82f6', isCircle: true, delay: 1.4, duration: 5 },
  { id: 15, left: 55, color: '#a855f7', isCircle: false, delay: 1.5, duration: 3 },
  { id: 16, left: 72, color: '#10b981', isCircle: true, delay: 1.6, duration: 4 },
  { id: 17, left: 89, color: '#f59e0b', isCircle: false, delay: 1.7, duration: 5 },
  { id: 18, left: 6, color: '#ec4899', isCircle: true, delay: 1.8, duration: 3 },
  { id: 19, left: 23, color: '#3b82f6', isCircle: false, delay: 1.9, duration: 4 },
  { id: 20, left: 40, color: '#a855f7', isCircle: true, delay: 0, duration: 5 },
  { id: 21, left: 57, color: '#10b981', isCircle: false, delay: 0.1, duration: 3 },
  { id: 22, left: 74, color: '#f59e0b', isCircle: true, delay: 0.2, duration: 4 },
  { id: 23, left: 91, color: '#ec4899', isCircle: false, delay: 0.3, duration: 5 },
  { id: 24, left: 8, color: '#3b82f6', isCircle: true, delay: 0.4, duration: 3 },
  { id: 25, left: 25, color: '#a855f7', isCircle: false, delay: 0.5, duration: 4 },
  { id: 26, left: 42, color: '#10b981', isCircle: true, delay: 0.6, duration: 5 },
  { id: 27, left: 59, color: '#f59e0b', isCircle: false, delay: 0.7, duration: 3 },
  { id: 28, left: 76, color: '#ec4899', isCircle: true, delay: 0.8, duration: 4 },
  { id: 29, left: 93, color: '#3b82f6', isCircle: false, delay: 0.9, duration: 5 },
  { id: 30, left: 10, color: '#a855f7', isCircle: true, delay: 1.0, duration: 3 },
  { id: 31, left: 27, color: '#10b981', isCircle: false, delay: 1.1, duration: 4 },
  { id: 32, left: 44, color: '#f59e0b', isCircle: true, delay: 1.2, duration: 5 },
  { id: 33, left: 61, color: '#ec4899', isCircle: false, delay: 1.3, duration: 3 },
  { id: 34, left: 78, color: '#3b82f6', isCircle: true, delay: 1.4, duration: 4 },
  { id: 35, left: 95, color: '#a855f7', isCircle: false, delay: 1.5, duration: 5 },
  { id: 36, left: 12, color: '#10b981', isCircle: true, delay: 1.6, duration: 3 },
  { id: 37, left: 29, color: '#f59e0b', isCircle: false, delay: 1.7, duration: 4 },
  { id: 38, left: 46, color: '#ec4899', isCircle: true, delay: 1.8, duration: 5 },
  { id: 39, left: 63, color: '#3b82f6', isCircle: false, delay: 1.9, duration: 3 },
  { id: 40, left: 80, color: '#a855f7', isCircle: true, delay: 0, duration: 4 },
  { id: 41, left: 97, color: '#10b981', isCircle: false, delay: 0.1, duration: 5 },
  { id: 42, left: 14, color: '#f59e0b', isCircle: true, delay: 0.2, duration: 3 },
  { id: 43, left: 31, color: '#ec4899', isCircle: false, delay: 0.3, duration: 4 },
  { id: 44, left: 48, color: '#3b82f6', isCircle: true, delay: 0.4, duration: 5 },
  { id: 45, left: 65, color: '#a855f7', isCircle: false, delay: 0.5, duration: 3 },
  { id: 46, left: 82, color: '#10b981', isCircle: true, delay: 0.6, duration: 4 },
  { id: 47, left: 99, color: '#f59e0b', isCircle: false, delay: 0.7, duration: 5 },
  { id: 48, left: 16, color: '#ec4899', isCircle: true, delay: 0.8, duration: 3 },
  { id: 49, left: 33, color: '#3b82f6', isCircle: false, delay: 0.9, duration: 4 }
]

export default function RetroSummary({ room, cards, participants, actionItems, usedEnvelopes, onExport, onBackToBoard }: Props) {
  const template = TEMPLATES[room.template as Template] || TEMPLATES['went-well-didnt']
  
  const totalCards = cards.length
  const totalVotes = cards.reduce((sum, card) => sum + card.votes, 0)
  const topCards = [...cards].sort((a, b) => b.votes - a.votes).slice(0, 3)
  const pendingActions = actionItems.filter(item => !item.is_done)

  // Select quip based on room id (deterministic but varied)
  const quip = useMemo(() => {
    const index = room.id.charCodeAt(0) % QUIPS.length
    return QUIPS[index]
  }, [room.id])

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
      {/* Confetti effect */}
{/* Confetti effect */}
<div className="fixed inset-0 pointer-events-none overflow-hidden">
  {CONFETTI_PARTICLES.map((particle) => (
    <div
      key={particle.id}
      className="absolute w-3 h-3 animate-confetti"
      style={{
        left: `${particle.left}%`,
        top: '-20px',
        backgroundColor: particle.color,
        borderRadius: particle.isCircle ? '50%' : '0',
        animationDelay: `${particle.delay}s`,
        animationDuration: `${particle.duration}s`
      }}
    />
  ))}
</div>

      <div className="max-w-4xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full border border-white/10 bg-white/5 mb-6">
            <span className="text-2xl">🎉</span>
            <span className="font-mono text-sm tracking-wider text-white/60">RETRO COMPLETE</span>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold mb-4">{room.name}</h1>
          <p className="text-xl text-white/50">{quip}</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          {[
            { label: 'Participants', value: participants.length, icon: '👥' },
            { label: 'Cards Added', value: totalCards, icon: '📝' },
            { label: 'Total Votes', value: totalVotes, icon: '👍' },
            { label: 'Envelopes Used', value: usedEnvelopes.length, icon: '🎁' }
          ].map((stat) => (
            <div key={stat.label} className="p-6 bg-white/[0.03] border border-white/10 rounded-2xl text-center">
              <span className="text-3xl mb-2 block">{stat.icon}</span>
              <p className="text-3xl font-bold mb-1">{stat.value}</p>
              <p className="text-sm text-white/40">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Top Voted Cards */}
        {topCards.length > 0 && (
          <div className="mb-12">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <span>🏆</span> Top Voted
            </h2>
            <div className="space-y-3">
              {topCards.map((card, index) => (
                <div
                  key={card.id}
                  className={`p-4 rounded-xl border ${
                    index === 0 
                      ? 'bg-amber-500/10 border-amber-500/30' 
                      : 'bg-white/[0.03] border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">
                        {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                      </span>
                      <div>
                        <p className="mb-1">{card.content}</p>
                        <p className="text-xs text-white/40">{card.column_type}</p>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-white/10 rounded-full text-sm">
                      👍 {card.votes}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cards by Column */}
        <div className="mb-12">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <span>📋</span> All Feedback
          </h2>
          <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${template.columns.length}, 1fr)` }}>
            {template.columns.map((column) => {
              const columnCards = cards.filter(c => c.column_type === column)
              return (
                <div key={column} className="p-4 bg-white/[0.02] border border-white/10 rounded-xl">
                  <h3 className="font-medium mb-3 pb-2 border-b border-white/10">
                    {column} ({columnCards.length})
                  </h3>
                  <ul className="space-y-2">
                    {columnCards
                      .sort((a, b) => b.votes - a.votes)
                      .map((card) => (
                        <li key={card.id} className="text-sm text-white/70 flex items-start gap-2">
                          <span className="text-white/30">•</span>
                          <span>{card.content}</span>
                          {card.votes > 0 && (
                            <span className="text-xs text-white/30 ml-auto">+{card.votes}</span>
                          )}
                        </li>
                      ))}
                    {columnCards.length === 0 && (
                      <li className="text-sm text-white/30 italic">No cards</li>
                    )}
                  </ul>
                </div>
              )
            })}
          </div>
        </div>

        {/* Action Items */}
        <div className="mb-12">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <span>✅</span> Action Items ({pendingActions.length} pending)
          </h2>
          <div className="p-6 bg-white/[0.02] border border-white/10 rounded-xl">
            {actionItems.length > 0 ? (
              <ul className="space-y-3">
                {actionItems.map((item) => (
                  <li key={item.id} className={`flex items-start gap-3 ${item.is_done ? 'opacity-50' : ''}`}>
                    <span>{item.is_done ? '✅' : '⬜'}</span>
                    <div>
                      <p className={item.is_done ? 'line-through' : ''}>{item.content}</p>
                      {item.owner_name && (
                        <p className="text-xs text-white/40">→ {item.owner_name}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-white/40 text-center py-4">No action items recorded</p>
            )}
          </div>
        </div>

        {/* Participants */}
        <div className="mb-12">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <span>👥</span> Participants
          </h2>
          <div className="flex flex-wrap gap-3">
            {participants.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-2 px-4 py-2 bg-white/[0.03] border border-white/10 rounded-full"
              >
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-emerald-500 flex items-center justify-center text-xs font-bold">
                  {p.display_name.charAt(0).toUpperCase()}
                </div>
                <span className="text-sm">{p.display_name}</span>
                {p.is_moderator && <span className="text-xs text-amber-400">👑</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-center gap-4">
          <button
            onClick={onBackToBoard}
            className="px-6 py-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors"
          >
            ← Back to Board
          </button>
          <button
            onClick={onExport}
            className="px-6 py-3 bg-gradient-to-r from-purple-500 to-emerald-500 rounded-xl font-semibold hover:opacity-90 transition-opacity"
          >
            📥 Export Summary
          </button>
        </div>
      </div>
    </div>
  )
}