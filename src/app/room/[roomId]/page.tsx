"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useRetroStore } from "@/store/useRetroStore";
import { TEMPLATES, Template, Card, Room, AVATARS } from "@/types";
import {
  getRandomEnvelope,
  EnvelopeEvent,
  ENVELOPE_EVENTS,
  MYSTERY_PROMPTS
} from "@/types/envelopes";
import EnvelopeEventModal from "@/components/EnvelopeEvent";
import { nanoid } from "nanoid";
import Timer from "@/components/Timer";
import ActionItems from "@/components/ActionItems";
import { ActionItem } from "@/types";
import RetroSummary from '@/components/RetroSummary';
import MoodSelector from '@/components/MoodSelector';

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params.roomId as string;

  const {
    room,
    setRoom,
    cards,
    setCards,
    addCard,
    updateCard,
    removeCard,
    participants,
    setParticipants,
    userId,
    setUserId,
  } = useRetroStore();

  const [loading, setLoading] = useState(true);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0]);
  const [newCardContent, setNewCardContent] = useState<Record<string, string>>({});
  const [isAnonymous, setIsAnonymous] = useState(true);

  // Envelope state
  const [showEnvelope, setShowEnvelope] = useState(false);
  const [currentEnvelope, setCurrentEnvelope] = useState<EnvelopeEvent | null>(null);
  const cardCountRef = useRef(0);

  const [actionItems, setActionItems] = useState<ActionItem[]>([]);

  // Drag & Drop State
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null); // For viewing stacks

  // --- 1. PARSE ACTIVE EVENT ---
  let activeEventData = null;
  if (room?.active_envelope) {
    const [id, payload] = room.active_envelope.split(':');
    const eventDef = ENVELOPE_EVENTS.find(e => e.id === id);
    
    if (eventDef) {
      let displayMessage = eventDef.description;
      if (id === 'pick-someone' && payload) {
        const targetUser = participants.find(p => p.user_id === payload);
        const targetName = targetUser?.display_name || 'Someone';
        const targetAvatar = targetUser?.avatar || '👤';
        displayMessage = `🎯 The chosen one is: ${targetAvatar} ${targetName}!`;
      } 
      else if (id === 'swap-question' && payload) {
        const promptIndex = parseInt(payload);
        displayMessage = `❓ Mystery Question: "${MYSTERY_PROMPTS[promptIndex]}"`;
      }
      activeEventData = { ...eventDef, displayMessage, payload };
    }
  }

  // --- JOIN ROOM ---
  const joinRoom = useCallback(
    async (oderId: string, name: string, avatar: string) => {
      await supabase.from("participants").insert({
        room_id: roomId,
        user_id: oderId,
        display_name: name,
        avatar: avatar,
        is_moderator: false,
      });
      localStorage.setItem("displayName", name);
      localStorage.setItem("userAvatar", avatar);
      setDisplayName(name);
      setSelectedAvatar(avatar);
      setShowJoinModal(false);
    },
    [roomId]
  );

  // --- INITIAL FETCH ---
  useEffect(() => {
    const init = async () => {
      try {
        let oderId = localStorage.getItem("oderId");
        const storedName = localStorage.getItem("displayName");
        const storedAvatar = localStorage.getItem("userAvatar");

        if (!oderId) {
          oderId = nanoid(8);
          localStorage.setItem("oderId", oderId);
        }
        setUserId(oderId);

        const { data: roomData, error: roomError } = await supabase
          .from("rooms").select("*").eq("id", roomId).single();

        if (roomError || !roomData) {
          alert("Room not found or connection failed.");
          router.push("/");
          return;
        }
        setRoom(roomData);

        const { data: actionItemsData } = await supabase
          .from("action_items").select("*").eq("room_id", roomId).order("created_at", { ascending: true });
        if (actionItemsData) setActionItems(actionItemsData);

        const { data: participantData } = await supabase
          .from("participants").select("*").eq("room_id", roomId).eq("user_id", oderId).maybeSingle();

        if (!participantData) {
          if (storedName && storedAvatar) {
            await joinRoom(oderId, storedName, storedAvatar);
          } else {
            setShowJoinModal(true);
          }
        } else {
          setDisplayName(participantData.display_name);
          setSelectedAvatar(participantData.avatar || AVATARS[0]);
        }

        const { data: cardsData } = await supabase
          .from("cards").select("*").eq("room_id", roomId).order("created_at", { ascending: true });
        if (cardsData) {
          setCards(cardsData);
          cardCountRef.current = cardsData.length;
        }

        const { data: participantsData } = await supabase
          .from("participants").select("*").eq("room_id", roomId);
        if (participantsData) setParticipants(participantsData);

      } catch (err) {
        console.error("Init Error:", err);
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [roomId, router, setRoom, setCards, setParticipants, setUserId, joinRoom]);

  // --- SUBSCRIPTIONS ---
  useEffect(() => {
    if (!roomId) return;

    const roomSubscription = supabase
      .channel(`room-${roomId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `id=eq.${roomId}` },
        (payload) => { if (payload.eventType === "UPDATE") setRoom(payload.new as Room); }
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "cards", filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.eventType === "INSERT") {
            addCard(payload.new as Card);
            cardCountRef.current += 1;
          } else if (payload.eventType === "UPDATE") {
            updateCard(payload.new as Card);
          } else if (payload.eventType === "DELETE") {
            removeCard(payload.old.id);
          }
        }
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "participants", filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            supabase.from("participants").select("*").eq("room_id", roomId).then(({ data }) => {
              if (data) setParticipants(data);
            });
          }
        }
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "action_items", filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.eventType === "INSERT") setActionItems((prev) => [...prev, payload.new as ActionItem]);
          else if (payload.eventType === "UPDATE") setActionItems((prev) => prev.map((item) => item.id === payload.new.id ? (payload.new as ActionItem) : item));
          else if (payload.eventType === "DELETE") setActionItems((prev) => prev.filter((item) => item.id !== payload.old.id));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(roomSubscription); };
  }, [roomId, setRoom, addCard, updateCard, removeCard, setParticipants]);

  const handleAddCard = async (columnType: string) => {
    const content = newCardContent[columnType]?.trim();
    if (!content || !userId) return;

    if (activeEventData?.id === 'emoji-only') {
      const isEmojiOnly = /^(\p{Emoji}|\s)+$/u.test(content)
      if (!isEmojiOnly) {
        alert('🤐 "Emoji Only" mode is active! No words allowed.')
        return
      }
    }

    await supabase.from("cards").insert({
      room_id: roomId,
      column_type: columnType,
      content,
      author_id: userId,
      is_anonymous: isAnonymous,
    });

    setNewCardContent({ ...newCardContent, [columnType]: "" });
  };

  const handleVote = async (card: Card) => {
    if (room?.phase !== "voting") return;
    await supabase.from("cards").update({ votes: card.votes + 1 }).eq("id", card.id);
  };

  const handleDeleteCard = async (cardId: string) => {
    removeCard(cardId);
    await supabase.from("cards").delete().eq("id", cardId);
  };

  // --- DRAG AND DROP HANDLERS ---
  const handleDragStart = (e: React.DragEvent, cardId: string) => {
    e.dataTransfer.effectAllowed = "move";
    setDraggedCardId(cardId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Necessary to allow dropping
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = async (e: React.DragEvent, targetCardId: string) => {
    e.preventDefault();
    if (!draggedCardId || draggedCardId === targetCardId) return;

    // Prevent dragging a parent into its own child (circular dependency check skipped for MVP)
    // Merge Logic: Update dragged card's parent_id to targetCardId
    const { error } = await supabase
      .from("cards")
      .update({ parent_id: targetCardId })
      .eq("id", draggedCardId);

    if (error) {
      alert("Failed to merge cards");
    } else {
      setDraggedCardId(null);
    }
  };

  const handleUngroup = async (cardId: string) => {
    await supabase.from("cards").update({ parent_id: null }).eq("id", cardId);
  };

  const changePhase = async (phase: string) => { await supabase.from("rooms").update({ phase }).eq("id", roomId); };
  const copyInviteLink = () => { navigator.clipboard.writeText(window.location.href); alert("Link copied!"); };

  const triggerRandomEnvelope = () => {
    const usedEnvelopes = room?.used_envelopes || [];
    const envelope = getRandomEnvelope(usedEnvelopes);
    if (envelope) { setCurrentEnvelope(envelope); setShowEnvelope(true); } 
    else { alert("All envelope events have been used!"); }
  };

  const handleEnvelopeAction = async (envelope: EnvelopeEvent) => {
    const usedEnvelopes = room?.used_envelopes || [];
    let newTimerSeconds = room?.timer_seconds
    let newTimerStart = room?.timer_started_at
    let activeEnvelopeId = envelope.id 

    if (envelope.action === 'pick-someone') {
      const candidates = participants.filter(p => !p.is_moderator)
      const target = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : participants[0]
      activeEnvelopeId = `${envelope.id}:${target.user_id}`
    }

    if (envelope.action === 'swap-question') {
      const promptIndex = Math.floor(Math.random() * MYSTERY_PROMPTS.length)
      activeEnvelopeId = `${envelope.id}:${promptIndex}`
    }

    if (envelope.action === 'bonus-time') {
      const currentSeconds = room?.timer_seconds || 0
      newTimerSeconds = (currentSeconds > 0 ? currentSeconds : 0) + 120
      if (!room?.timer_started_at) newTimerStart = new Date().toISOString()
    } else if (envelope.action === 'everyone-answers') {
      newTimerSeconds = 60
      newTimerStart = new Date().toISOString()
    }

    if (envelope.action === "reverse-order") {
      await supabase.from("rooms").update({ reverse_order: !room?.reverse_order }).eq("id", roomId);
    }

    if (envelope.action === "swap-host" && participants.length > 1) {
      const nonModerators = participants.filter((p) => p.user_id !== room?.moderator_id);
      if (nonModerators.length > 0) {
        const newModerator = nonModerators[Math.floor(Math.random() * nonModerators.length)];
        await supabase.from("rooms").update({ moderator_id: newModerator.user_id }).eq("id", roomId);
        await supabase.from("participants").update({ is_moderator: false }).eq("room_id", roomId);
        await supabase.from("participants").update({ is_moderator: true }).eq("id", newModerator.id);
      }
    }

    await supabase.from("rooms").update({
      used_envelopes: [...usedEnvelopes, envelope.id],
      active_envelope: activeEnvelopeId,
      timer_seconds: newTimerSeconds,
      timer_started_at: newTimerStart
    }).eq("id", roomId);

    setShowEnvelope(false);
    setCurrentEnvelope(null);
  };

  const handleEnvelopeClose = () => { setShowEnvelope(false); setCurrentEnvelope(null); };

  if (loading) return <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">Loading...</div>;

  const exportSummary = () => {
    const template = TEMPLATES[room?.template as Template] || TEMPLATES['went-well-didnt']
    let markdown = `# ${room?.name} - Retro Summary\n\n`
    markdown += `**Date:** ${new Date().toLocaleDateString()}\n\n`
    markdown += `## Feedback\n\n`
    template.columns.forEach(column => {
      const columnCards = cards.filter(c => c.column_type === column)
      markdown += `### ${column}\n`
      columnCards.sort((a, b) => b.votes - a.votes).forEach(card => {
        markdown += `- ${card.content}${card.votes > 0 ? ` (+${card.votes})` : ''}\n`
      })
      markdown += '\n'
    })
    markdown += `## Action Items\n\n`
    actionItems.forEach(item => {
      markdown += `- [${item.is_done ? 'x' : ' '}] ${item.content}${item.owner_name ? ` → ${item.owner_name}` : ''}\n`
    })
    const blob = new Blob([markdown], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${room?.name?.replace(/\s+/g, '-').toLowerCase()}-retro.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const template = TEMPLATES[room?.template as Template] || TEMPLATES["went-well-didnt"];
  const isModerator = room?.moderator_id === userId;

  if (room?.phase === 'ended') {
    return <RetroSummary room={room} cards={cards} participants={participants} actionItems={actionItems} usedEnvelopes={room.used_envelopes || []} onExport={exportSummary} onBackToBoard={() => changePhase('discussion')} />
  }

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white">
      <header className="border-b border-white/10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-2xl">🎯</span>
            <div><h1 className="font-bold text-lg">{room?.name}</h1><p className="text-sm text-white/40">{template.name}</p></div>
          </div>
          {room?.is_quick_mode && (
            <div className="bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-b border-amber-500/30 px-6 py-2">
              <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-amber-400"><span>⚡</span><span className="text-sm font-medium">Quick Retro Mode</span></div>
            </div>
          )}
          <div className="flex items-center gap-4">
            <Timer roomId={roomId} timerSeconds={room?.timer_seconds ?? null} timerStartedAt={room?.timer_started_at ?? null} isModerator={isModerator} />
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10">
              <span className="text-sm capitalize">{room?.phase}</span>
            </div>
            {room?.reverse_order && <div className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-xs font-medium">🔄 Reversed</div>}
            
            <div className="flex -space-x-2">
              {participants.slice(0, 5).map((p) => (
                <div key={p.id} className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-emerald-500 flex items-center justify-center text-sm font-bold border-2 border-[#0a0a0a]" title={p.display_name}>
                  {p.avatar || p.display_name.charAt(0).toUpperCase()}
                </div>
              ))}
              {participants.length > 5 && <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-xs border-2 border-[#0a0a0a]">+{participants.length - 5}</div>}
            </div>

            <button onClick={copyInviteLink} className="px-4 py-2 text-sm bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors">Copy Link</button>
            {isModerator && (
              <>
                <div className="h-8 w-px bg-white/10 mx-2" />
                <button onClick={triggerRandomEnvelope} className="px-4 py-2 text-sm bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors">🎁 Event</button>
                <select value={room?.phase} onChange={(e) => changePhase(e.target.value)} className="px-4 py-2 text-sm bg-white/5 border border-white/10 rounded-lg cursor-pointer">
                  <option value="writing">✍️ Writing</option>
                  <option value="voting">🗳️ Voting</option>
                  <option value="discussion">💬 Discussion</option>
                  <option value="ended">✅ Ended</option>
                </select>
              </>
            )}
          </div>
        </div>
      </header>

      {activeEventData && (
        <div className="w-full py-3 px-4 flex items-center justify-center gap-3 animate-slide-down bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border-b border-amber-500/20">
          <span className="text-2xl animate-bounce">{activeEventData.icon}</span>
          <div className="text-center">
            <p className="font-bold text-amber-200">{activeEventData.name} Active!</p>
            <p className="text-sm text-white/70">{activeEventData.displayMessage}</p>
          </div>
          {isModerator && (
            <button onClick={() => supabase.from('rooms').update({ active_envelope: null }).eq('id', roomId)} className="ml-4 px-3 py-1 text-xs bg-white/10 hover:bg-white/20 rounded-full transition-colors cursor-pointer">Dismiss</button>
          )}
        </div>
      )}

      <div className="max-w-7xl mx-auto p-6">
        <MoodSelector roomId={roomId} oderId={userId || ''} participants={participants} currentMood={participants.find(p => p.user_id === userId)?.mood || null} showResults={room?.show_mood_results || false} isModerator={isModerator} />
        
        <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${template.columns.length}, 1fr)` }}>
          {template.columns.map((column) => {
            // FILTER CARDS: Only show top-level cards (no parent_id)
            const columnCards = cards.filter((c) => c.column_type === column && !c.parent_id);
            
            return (
              <div key={column} className="flex flex-col">
                <h2 className="font-semibold mb-4 border-b border-white/10 pb-3">{column}</h2>
                {room?.phase === "writing" && (
                  <div className="mb-4">
                    <textarea
                      value={newCardContent[column] || ""}
                      onChange={(e) => setNewCardContent({ ...newCardContent, [column]: e.target.value })}
                      placeholder={activeEventData?.id === 'emoji-only' ? "Emoji only! 🤫" : "Add a card..."}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm"
                      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleAddCard(column); } }}
                    />
                    <button onClick={() => handleAddCard(column)} className="mt-2 w-full py-2 text-sm bg-white/5 border border-white/10 rounded-lg">+ Add Card</button>
                  </div>
                )}
                
                <div className="space-y-3">
                  {columnCards.sort((a, b) => room?.phase === "discussion" ? (room?.reverse_order ? a.votes - b.votes : b.votes - a.votes) : 0)
                    .map((card) => {
                      const author = participants.find((p) => p.user_id === card.author_id);
                      // Find children
                      const childCards = cards.filter(c => c.parent_id === card.id);
                      const isStack = childCards.length > 0;
                      const isExpanded = expandedCardId === card.id;

                      return (
                        <div 
                          key={card.id} 
                          // --- DRAGGABLE ATTRIBUTES ---
                          draggable={room?.phase !== 'writing'} // Only drag after writing
                          onDragStart={(e) => handleDragStart(e, card.id)}
                          onDragOver={handleDragOver}
                          onDrop={(e) => handleDrop(e, card.id)}
                          className={`group p-4 bg-white/[0.03] border border-white/10 rounded-xl transition-colors hover:bg-white/[0.05] ${draggedCardId === card.id ? 'opacity-50' : ''}`}
                        >
                          {/* Main Card Content */}
                          <div className="flex justify-between items-start mb-2">
                            <p className="text-sm">{card.content}</p>
                            {isStack && (
                              <button 
                                onClick={() => setExpandedCardId(isExpanded ? null : card.id)}
                                className="px-2 py-0.5 text-xs bg-purple-500/20 text-purple-300 rounded-full hover:bg-purple-500/30"
                              >
                                {isExpanded ? 'Collapse' : `+${childCards.length} more`}
                              </button>
                            )}
                          </div>

                          <div className="flex items-center justify-between mt-2">
                            <span className="text-xs text-white/30 flex items-center gap-1">
                              {card.is_anonymous ? "🎭 Anonymous" : <>{author?.avatar} {author?.display_name}</>}
                            </span>
                            <div className="flex items-center gap-2">
                              {card.author_id === userId && room?.phase === "writing" && (
                                <button onClick={() => handleDeleteCard(card.id)} className="text-xs text-red-400 opacity-0 group-hover:opacity-100">Delete</button>
                              )}
                              {room?.phase === "voting" && (
                                <button onClick={() => handleVote(card)} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5"><span>👍</span><span className="text-xs">{card.votes}</span></button>
                              )}
                              {room?.phase === "discussion" && card.votes > 0 && (
                                <span className="flex items-center gap-1 px-2 py-1 bg-purple-500/20 rounded-lg text-purple-300"><span>👍</span><span className="text-xs">{card.votes}</span></span>
                              )}
                            </div>
                          </div>

                          {/* EXPANDED STACK VIEW */}
                          {isExpanded && isStack && (
                            <div className="mt-3 pl-3 border-l-2 border-white/10 space-y-2">
                              {childCards.map(child => {
                                const childAuthor = participants.find(p => p.user_id === child.author_id);
                                return (
                                  <div key={child.id} className="p-2 bg-white/5 rounded-lg">
                                    <div className="flex justify-between items-start">
                                      <p className="text-xs text-white/80">{child.content}</p>
                                      <button 
                                        onClick={() => handleUngroup(child.id)}
                                        className="text-[10px] text-red-400 hover:text-red-300 ml-2"
                                        title="Ungroup"
                                      >
                                        ⏏
                                      </button>
                                    </div>
                                    <span className="text-[10px] text-white/30 block mt-1">
                                      {child.is_anonymous ? "Anonymous" : childAuthor?.display_name}
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            );
          })}
        </div>
        
        {room?.phase === "writing" && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-3 bg-[#141414] border border-white/10 rounded-full shadow-lg">
            <span className="text-sm text-white/60">Post as:</span>
            <button onClick={() => setIsAnonymous(true)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${isAnonymous ? "bg-white/10 text-white" : "text-white/40"}`}>🎭 Anonymous</button>
            <button onClick={() => setIsAnonymous(false)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${!isAnonymous ? "bg-white/10 text-white" : "text-white/40"}`}>{selectedAvatar} {displayName}</button>
          </div>
        )}
      </div>

      {showJoinModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#141414] border border-white/10 rounded-3xl p-8 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4">Join Retro</h2>
            <div className="space-y-4">
              <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Your name" className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl" />
              <div>
                <label className="block text-sm text-white/60 mb-2">Choose Avatar</label>
                <div className="grid grid-cols-5 gap-2 p-2 bg-white/5 rounded-xl border border-white/10 max-h-32 overflow-y-auto">
                  {AVATARS.map((avatar) => (
                    <button key={avatar} onClick={() => setSelectedAvatar(avatar)} className={`text-2xl p-2 rounded-lg hover:bg-white/10 transition-colors ${selectedAvatar === avatar ? 'bg-white/20 ring-2 ring-purple-500' : ''}`}>{avatar}</button>
                  ))}
                </div>
              </div>
              <button onClick={() => userId && joinRoom(userId, displayName, selectedAvatar)} disabled={!displayName.trim()} className="w-full py-3 bg-gradient-to-r from-purple-500 to-emerald-500 text-white rounded-xl font-bold">Join Room</button>
            </div>
          </div>
        </div>
      )}

      {showEnvelope && currentEnvelope && <EnvelopeEventModal envelope={currentEnvelope} onClose={handleEnvelopeClose} onAction={handleEnvelopeAction} />}
      <ActionItems roomId={roomId} actionItems={actionItems} participants={participants} userId={userId} isModerator={isModerator} />
    </main>
  );
}