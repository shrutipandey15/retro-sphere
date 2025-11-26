'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { ActionItem, Participant } from '@/types'

interface Props {
  roomId: string
  actionItems: ActionItem[]
  participants: Participant[]
  userId: string | null
  isModerator: boolean
}

export default function ActionItems({ roomId, actionItems, participants, userId, isModerator }: Props) {
  const [newItem, setNewItem] = useState('')
  const [selectedOwner, setSelectedOwner] = useState<string>('')
  const [isExpanded, setIsExpanded] = useState(true)

  const addActionItem = async () => {
    if (!newItem.trim()) return

    const owner = participants.find(p => p.user_id === selectedOwner)

    await supabase.from('action_items').insert({
      room_id: roomId,
      content: newItem.trim(),
      owner_id: selectedOwner || null,
      owner_name: owner?.display_name || null
    })

    setNewItem('')
    setSelectedOwner('')
  }

  const toggleDone = async (item: ActionItem) => {
    await supabase.from('action_items').update({ is_done: !item.is_done }).eq('id', item.id)
  }

  const deleteItem = async (itemId: string) => {
    await supabase.from('action_items').delete().eq('id', itemId)
  }

  const pendingItems = actionItems.filter(item => !item.is_done)
  const doneItems = actionItems.filter(item => item.is_done)

  return (
    <div className="fixed right-6 bottom-6 w-80 bg-[#141414] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-40">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 flex items-center justify-between bg-gradient-to-r from-purple-500/10 to-emerald-500/10 border-b border-white/10"
      >
        <div className="flex items-center gap-2">
          <span>📋</span>
          <span className="font-semibold">Action Items</span>
          {pendingItems.length > 0 && (
            <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 text-xs rounded-full">
              {pendingItems.length}
            </span>
          )}
        </div>
        <span className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}>▼</span>
      </button>

      {isExpanded && (
        <div className="max-h-96 overflow-y-auto">
          {/* Add new item */}
          <div className="p-4 border-b border-white/10">
            <textarea
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="Add action item..."
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm resize-none focus:outline-none focus:border-white/30"
              rows={2}
            />
            <div className="flex gap-2 mt-2">
              <select
                value={selectedOwner}
                onChange={(e) => setSelectedOwner(e.target.value)}
                className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm cursor-pointer focus:outline-none"
              >
                <option value="">No owner</option>
                {participants.map((p) => (
                  <option key={p.user_id} value={p.user_id}>
                    {p.display_name}
                  </option>
                ))}
              </select>
              <button
                onClick={addActionItem}
                disabled={!newItem.trim()}
                className="px-4 py-2 bg-purple-500 text-white text-sm font-medium rounded-lg hover:bg-purple-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add
              </button>
            </div>
          </div>

          {/* Pending items */}
          {pendingItems.length > 0 && (
            <div className="p-4 space-y-2">
              {pendingItems.map((item) => (
                <div
                  key={item.id}
                  className="group flex items-start gap-3 p-3 bg-white/[0.02] rounded-lg hover:bg-white/[0.05] transition-colors"
                >
                  <button
                    onClick={() => toggleDone(item)}
                    className="mt-0.5 w-5 h-5 rounded border-2 border-white/20 hover:border-purple-400 transition-colors flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">{item.content}</p>
                    {item.owner_name && (
                      <p className="text-xs text-white/40 mt-1">→ {item.owner_name}</p>
                    )}
                  </div>
                  {isModerator && (
                    <button
                      onClick={() => deleteItem(item.id)}
                      className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-all"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Done items */}
          {doneItems.length > 0 && (
            <div className="p-4 pt-0">
              <p className="text-xs text-white/30 mb-2">Completed ({doneItems.length})</p>
              <div className="space-y-2">
                {doneItems.map((item) => (
                  <div
                    key={item.id}
                    className="group flex items-start gap-3 p-3 bg-white/[0.02] rounded-lg opacity-50"
                  >
                    <button
                      onClick={() => toggleDone(item)}
                      className="mt-0.5 w-5 h-5 rounded border-2 border-emerald-500 bg-emerald-500 flex items-center justify-center flex-shrink-0"
                    >
                      <span className="text-xs">✓</span>
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm line-through">{item.content}</p>
                      {item.owner_name && (
                        <p className="text-xs text-white/40 mt-1">→ {item.owner_name}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty state */}
          {actionItems.length === 0 && (
            <div className="p-8 text-center text-white/30">
              <p className="text-3xl mb-2">📝</p>
              <p className="text-sm">No action items yet</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}