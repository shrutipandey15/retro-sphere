'use client'

import { useEffect, useMemo } from 'react'
import { Room, Card, Participant, ActionItem, TEMPLATES, Template } from '@/types'
import confetti from 'canvas-confetti'
import { 
  Trophy, 
  Users, 
  FileText, 
  ThumbsUp, 
  Gift, 
  ClipboardList, 
  CheckSquare, 
  PartyPopper,
  Download,
  FileJson,
  ArrowLeft
} from 'lucide-react'

interface Props {
  room: Room
  cards: Card[]
  participants: Participant[]
  actionItems: ActionItem[]
  usedEnvelopes: string[]
  onExportMarkdown: () => void
  onExportPdf: () => void
  onBackToBoard: () => void
}

const QUIPS = [
  "Another retro survived. GG team!",
  "Sprint complete. Bugs: unknown. Vibes: immaculate.",
  "We came, we retro'd, we conquered.",
  "Retrospective complete. Coffee levels critical.",
  "Team sync achieved. Chaos minimized.",
  "Sprint reviewed. No developers were harmed.",
  "Feedback collected. Improvement loading..."
]

export default function RetroSummary({ 
  room, 
  cards, 
  participants, 
  actionItems, 
  usedEnvelopes, 
  onExportMarkdown, 
  onExportPdf, 
  onBackToBoard 
}: Props) {
  const template = TEMPLATES[room.template as Template] || TEMPLATES['went-well-didnt']
  
  const totalCards = cards.length
  const totalVotes = cards.reduce((sum, card) => sum + card.votes, 0)
  const topCards = [...cards].sort((a, b) => b.votes - a.votes).slice(0, 3)
  const pendingActions = actionItems.filter(item => !item.is_done)

  const quip = useMemo(() => {
    const index = room.id.charCodeAt(0) % QUIPS.length
    return QUIPS[index]
  }, [room.id])
  // Trigger confetti on mount
  useEffect(() => {
    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 2,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#a855f7', '#10b981', '#f59e0b']
      });
      confetti({
        particleCount: 2,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#a855f7', '#10b981', '#f59e0b']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };

    frame();
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
      <div className="max-w-4xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full border border-white/10 bg-white/5 mb-6">
            <PartyPopper className="text-purple-400" size={24} />
            <span className="font-mono text-sm tracking-wider text-white/60">RETRO COMPLETE</span>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold mb-4">{room.name}</h1>
          <p className="text-xl text-white/50">{quip}</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          {[
            { label: 'Participants', value: participants.length, icon: Users, color: 'text-blue-400' },
            { label: 'Cards Added', value: totalCards, icon: FileText, color: 'text-emerald-400' },
            { label: 'Total Votes', value: totalVotes, icon: ThumbsUp, color: 'text-amber-400' },
            { label: 'Envelopes Used', value: usedEnvelopes.length, icon: Gift, color: 'text-pink-400' }
          ].map((stat) => (
            <div key={stat.label} className="p-6 bg-white/[0.03] border border-white/10 rounded-2xl text-center group hover:bg-white/[0.05] transition-colors">
              <div className="mb-3 flex justify-center">
                <stat.icon className={`${stat.color} group-hover:scale-110 transition-transform`} size={32} />
              </div>
              <p className="text-3xl font-bold mb-1">{stat.value}</p>
              <p className="text-sm text-white/40">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Top Voted Cards */}
        {topCards.length > 0 && (
          <div className="mb-12">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Trophy className="text-yellow-500" size={20} /> Top Voted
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
                      <div className={`mt-1 ${
                        index === 0 ? 'text-yellow-400' : 
                        index === 1 ? 'text-gray-400' : 'text-orange-700'
                      }`}>
                        <Trophy size={24} fill={index === 0 ? "currentColor" : "none"} />
                      </div>
                      <div>
                        <p className="mb-1">{card.content}</p>
                        <p className="text-xs text-white/40">{card.column_type}</p>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-white/10 rounded-full text-sm flex items-center gap-1">
                      <ThumbsUp size={14} /> {card.votes}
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
            <ClipboardList className="text-purple-400" size={20} /> All Feedback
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
                          <span className="text-white/30 mt-1"><div className="w-1.5 h-1.5 rounded-full bg-white/30" /></span>
                          <span>{card.content}</span>
                          {card.votes > 0 && (
                            <span className="text-xs text-white/30 ml-auto whitespace-nowrap">+{card.votes}</span>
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
            <CheckSquare className="text-emerald-400" size={20} /> Action Items ({pendingActions.length} pending)
          </h2>
          <div className="p-6 bg-white/[0.02] border border-white/10 rounded-xl">
            {actionItems.length > 0 ? (
              <ul className="space-y-3">
                {actionItems.map((item) => (
                  <li key={item.id} className={`flex items-start gap-3 ${item.is_done ? 'opacity-50' : ''}`}>
                    <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center ${
                      item.is_done ? 'border-emerald-500 bg-emerald-500/20 text-emerald-500' : 'border-white/20'
                    }`}>
                      {item.is_done && <CheckSquare size={12} />}
                    </div>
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
            <Users className="text-blue-400" size={20} /> Participants
          </h2>
          <div className="flex flex-wrap gap-3">
            {participants.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-2 px-4 py-2 bg-white/[0.03] border border-white/10 rounded-full"
              >
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-emerald-500 flex items-center justify-center text-xs font-bold text-white shadow-sm">
                  {p.display_name.charAt(0).toUpperCase()}
                </div>
                <span className="text-sm">{p.display_name}</span>
                {p.is_moderator && <div className="text-amber-400" title="Moderator"><Trophy size={12} /></div>}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-center gap-4">
          <button
            onClick={onBackToBoard}
            className="flex items-center gap-2 px-6 py-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors"
          >
            <ArrowLeft size={18} /> Back to Board
          </button>
          <div className="flex gap-2">
            <button
              onClick={onExportMarkdown}
              className="flex items-center gap-2 px-6 py-3 bg-white/10 border border-white/10 rounded-xl font-semibold hover:bg-white/20 transition-all"
            >
              <FileJson size={18} /> Export Markdown
            </button>
            <button
              onClick={onExportPdf}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-emerald-500 rounded-xl font-semibold hover:opacity-90 transition-opacity"
            >
              <Download size={18} /> Export PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}