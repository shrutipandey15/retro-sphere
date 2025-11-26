"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useRetroStore } from "@/store/useRetroStore";
import { TEMPLATES, Template, Card, Room } from "@/types";
import { getRandomEnvelope, EnvelopeEvent } from "@/types/envelopes";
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
  const [newCardContent, setNewCardContent] = useState<Record<string, string>>(
    {}
  );
  const [isAnonymous, setIsAnonymous] = useState(true);

  // Envelope state
  const [showEnvelope, setShowEnvelope] = useState(false);
  const [currentEnvelope, setCurrentEnvelope] = useState<EnvelopeEvent | null>(
    null
  );
  const cardCountRef = useRef(0);

  const [actionItems, setActionItems] = useState<ActionItem[]>([]);

  const joinRoom = useCallback(
    async (oderId: string, name: string) => {
      await supabase.from("participants").insert({
        room_id: roomId,
        user_id: oderId,
        display_name: name,
        is_moderator: false,
      });
      localStorage.setItem("displayName", name);
      setDisplayName(name);
      setShowJoinModal(false);
    },
    [roomId]
  );

  useEffect(() => {
    const init = async () => {
      let oderId = localStorage.getItem("oderId");
      const storedName = localStorage.getItem("displayName");

      if (!oderId) {
        oderId = nanoid(8);
        localStorage.setItem("oderId", oderId);
      }
      setUserId(oderId);

      const { data: roomData, error: roomError } = await supabase
        .from("rooms")
        .select("*")
        .eq("id", roomId)
        .single();

      if (roomError || !roomData) {
        alert("Room not found");
        router.push("/");
        return;
      }

      setRoom(roomData);

      // Fetch action items
      const { data: actionItemsData } = await supabase
        .from("action_items")
        .select("*")
        .eq("room_id", roomId)
        .order("created_at", { ascending: true });

      if (actionItemsData) setActionItems(actionItemsData);

      const { data: participantData } = await supabase
        .from("participants")
        .select("*")
        .eq("room_id", roomId)
        .eq("user_id", oderId)
        .single();

      if (!participantData) {
        if (storedName) {
          await joinRoom(oderId, storedName);
        } else {
          setShowJoinModal(true);
        }
      } else {
        setDisplayName(participantData.display_name);
      }

      const { data: cardsData } = await supabase
        .from("cards")
        .select("*")
        .eq("room_id", roomId)
        .order("created_at", { ascending: true });

      if (cardsData) {
        setCards(cardsData);
        cardCountRef.current = cardsData.length;
      }

      const { data: participantsData } = await supabase
        .from("participants")
        .select("*")
        .eq("room_id", roomId);

      if (participantsData) setParticipants(participantsData);

      setLoading(false);
    };

    init();
  }, [roomId, router, setRoom, setCards, setParticipants, setUserId, joinRoom]);

  useEffect(() => {
    if (!roomId) return;

    const roomSubscription = supabase
      .channel(`room-${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "rooms",
          filter: `id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.eventType === "UPDATE") {
            setRoom(payload.new as Room);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "cards",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            addCard(payload.new as Card);

            // Check for envelope trigger (every 5 cards, 20% chance)
            cardCountRef.current += 1;
            if (cardCountRef.current % 5 === 0 && Math.random() < 0.2) {
              const usedEnvelopes = room?.used_envelopes || [];
              const envelope = getRandomEnvelope(usedEnvelopes);
              if (envelope) {
                setCurrentEnvelope(envelope);
                setShowEnvelope(true);
              }
            }
          } else if (payload.eventType === "UPDATE") {
            updateCard(payload.new as Card);
          } else if (payload.eventType === "DELETE") {
            removeCard(payload.old.id);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "participants",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          if (
            payload.eventType === "INSERT" ||
            payload.eventType === "UPDATE"
          ) {
            supabase
              .from("participants")
              .select("*")
              .eq("room_id", roomId)
              .then(({ data }) => {
                if (data) setParticipants(data);
              });
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "action_items",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setActionItems((prev) => [...prev, payload.new as ActionItem]);
          } else if (payload.eventType === "UPDATE") {
            setActionItems((prev) =>
              prev.map((item) =>
                item.id === payload.new.id ? (payload.new as ActionItem) : item
              )
            );
          } else if (payload.eventType === "DELETE") {
            setActionItems((prev) =>
              prev.filter((item) => item.id !== payload.old.id)
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(roomSubscription);
    };
  }, [
    roomId,
    room?.used_envelopes,
    setRoom,
    addCard,
    updateCard,
    removeCard,
    setParticipants,
  ]);

  const handleAddCard = async (columnType: string) => {
    const content = newCardContent[columnType]?.trim();
    if (!content || !userId) return;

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
    await supabase
      .from("cards")
      .update({ votes: card.votes + 1 })
      .eq("id", card.id);
  };

  const handleDeleteCard = async (cardId: string) => {
    await supabase.from("cards").delete().eq("id", cardId);
  };

  const changePhase = async (phase: string) => {
    await supabase.from("rooms").update({ phase }).eq("id", roomId);
  };

  const copyInviteLink = () => {
    navigator.clipboard.writeText(window.location.href);
    alert("Link copied!");
  };

  const triggerRandomEnvelope = () => {
    const usedEnvelopes = room?.used_envelopes || [];
    const envelope = getRandomEnvelope(usedEnvelopes);
    if (envelope) {
      setCurrentEnvelope(envelope);
      setShowEnvelope(true);
    } else {
      alert("All envelope events have been used!");
    }
  };

  const handleEnvelopeAction = async (envelope: EnvelopeEvent) => {
    const usedEnvelopes = room?.used_envelopes || [];

    // Mark envelope as used
    await supabase
      .from("rooms")
      .update({
        used_envelopes: [...usedEnvelopes, envelope.id],
        active_envelope: envelope.id,
      })
      .eq("id", roomId);

    // Handle specific actions
    if (envelope.action === "swap-host" && participants.length > 1) {
      const nonModerators = participants.filter(
        (p) => p.user_id !== room?.moderator_id
      );
      if (nonModerators.length > 0) {
        const randomIndex = Math.floor(Math.random() * nonModerators.length);
        const newModerator = nonModerators[randomIndex];
        await supabase
          .from("rooms")
          .update({ moderator_id: newModerator.user_id })
          .eq("id", roomId);
        await supabase
          .from("participants")
          .update({ is_moderator: false })
          .eq("room_id", roomId);
        await supabase
          .from("participants")
          .update({ is_moderator: true })
          .eq("id", newModerator.id);
      }
    }

    if (envelope.action === "reverse-order") {
      await supabase
        .from("rooms")
        .update({ reverse_order: !room?.reverse_order })
        .eq("id", roomId);
    }

    setShowEnvelope(false);
    setCurrentEnvelope(null);
  };

  const handleEnvelopeClose = () => {
    setShowEnvelope(false);
    setCurrentEnvelope(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="animate-pulse text-xl">Loading retro...</div>
      </div>
    );
  }

  const exportSummary = () => {
  const template = TEMPLATES[room?.template as Template] || TEMPLATES['went-well-didnt']
  
  let markdown = `# ${room?.name} - Retro Summary\n\n`
  markdown += `**Date:** ${new Date().toLocaleDateString()}\n`
  markdown += `**Participants:** ${participants.map(p => p.display_name).join(', ')}\n\n`
  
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

  const template =
    TEMPLATES[room?.template as Template] || TEMPLATES["went-well-didnt"];
  const isModerator = room?.moderator_id === userId;

  // Show summary when retro ends
if (room?.phase === 'ended') {
  return (
    <RetroSummary
      room={room}
      cards={cards}
      participants={participants}
      actionItems={actionItems}
      usedEnvelopes={room.used_envelopes || []}
      onExport={exportSummary}
      onBackToBoard={() => changePhase('discussion')}
    />
  )
}

return (
  <main className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <header className="border-b border-white/10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-2xl">🎯</span>
            <div>
              <h1 className="font-bold text-lg">{room?.name}</h1>
              <p className="text-sm text-white/40">{template.name}</p>
            </div>
          </div>
          {/* Quick Mode Banner */}
{room?.is_quick_mode && (
  <div className="bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-b border-amber-500/30 px-6 py-2">
    <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-amber-400">
      <span>⚡</span>
      <span className="text-sm font-medium">Quick Retro Mode</span>
      <span className="text-xs text-amber-400/60">· 5 min timer · Streamlined flow</span>
    </div>
  </div>
)}

          <div className="flex items-center gap-4">
            {/* Timer */}
            <Timer
              roomId={roomId}
              timerSeconds={room?.timer_seconds ?? null}
              timerStartedAt={room?.timer_started_at ?? null}
              isModerator={isModerator}
            />
            {/* Phase indicator */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10">
              <div
                className={`w-2 h-2 rounded-full ${
                  room?.phase === "writing"
                    ? "bg-emerald-400"
                    : room?.phase === "voting"
                    ? "bg-purple-400"
                    : room?.phase === "discussion"
                    ? "bg-amber-400"
                    : "bg-white/40"
                }`}
              />
              <span className="text-sm capitalize">{room?.phase}</span>
            </div>

            {/* Reverse order indicator */}
            {room?.reverse_order && (
              <div className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-xs font-medium">
                🔄 Reversed
              </div>
            )}

            {/* Participants */}
            <div className="flex -space-x-2">
              {participants.slice(0, 5).map((p) => (
                <div
                  key={p.id}
                  className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-emerald-500 flex items-center justify-center text-xs font-bold border-2 border-[#0a0a0a]"
                  title={p.display_name}
                >
                  {p.display_name.charAt(0).toUpperCase()}
                </div>
              ))}
              {participants.length > 5 && (
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-xs border-2 border-[#0a0a0a]">
                  +{participants.length - 5}
                </div>
              )}
            </div>

            <button
              onClick={copyInviteLink}
              className="px-4 py-2 text-sm bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors"
            >
              Copy Link
            </button>

            {/* Moderator controls */}
            {isModerator && (
              <>
                <button
                  onClick={triggerRandomEnvelope}
                  className="px-4 py-2 text-sm bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-lg hover:from-amber-500/30 hover:to-orange-500/30 transition-colors"
                >
                  🎁 Envelope
                </button>
                <select
                  value={room?.phase}
                  onChange={(e) => changePhase(e.target.value)}
                  className="px-4 py-2 text-sm bg-white/5 border border-white/10 rounded-lg cursor-pointer"
                >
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

      {/* Board */}
      <div className="max-w-7xl mx-auto p-6">
  {/* Mood Selector */}
  <MoodSelector
    roomId={roomId}
    oderId={userId || ''}
    participants={participants}
    currentMood={participants.find(p => p.user_id === userId)?.mood || null}
    showResults={room?.show_mood_results || false}
    isModerator={isModerator}
  />
        <div
          className="grid gap-6"
          style={{
            gridTemplateColumns: `repeat(${template.columns.length}, 1fr)`,
          }}
        >
          {template.columns.map((column) => {
            const columnCards = cards.filter((c) => c.column_type === column);

            return (
              <div key={column} className="flex flex-col">
                {/* Column header */}
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
                  <h2 className="font-semibold">{column}</h2>
                  <span className="text-sm text-white/40">
                    {columnCards.length}
                  </span>
                </div>

                {/* Add card input */}
                {room?.phase === "writing" && (
                  <div className="mb-4">
                    <textarea
                      value={newCardContent[column] || ""}
                      onChange={(e) =>
                        setNewCardContent({
                          ...newCardContent,
                          [column]: e.target.value,
                        })
                      }
                      placeholder="Add a card..."
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm resize-none focus:outline-none focus:border-white/30 transition-colors"
                      rows={2}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleAddCard(column);
                        }
                      }}
                    />
                    <button
                      onClick={() => handleAddCard(column)}
                      className="mt-2 w-full py-2 text-sm bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors"
                    >
                      + Add Card
                    </button>
                  </div>
                )}

                {/* Cards */}
                <div className="space-y-3 flex-1">
                  {columnCards
                    .sort((a, b) => {
                      if (
                        room?.phase === "voting" ||
                        room?.phase === "discussion"
                      ) {
                        return room?.reverse_order
                          ? a.votes - b.votes
                          : b.votes - a.votes;
                      }
                      return 0;
                    })
                    .map((card) => (
                      <div
                        key={card.id}
                        className="group p-4 bg-white/[0.03] border border-white/10 rounded-xl hover:bg-white/[0.05] transition-colors"
                      >
                        <p className="text-sm mb-3">{card.content}</p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-white/30">
                            {card.is_anonymous
                              ? "Anonymous"
                              : participants.find(
                                  (p) => p.user_id === card.author_id
                                )?.display_name || "Unknown"}
                          </span>
                          <div className="flex items-center gap-2">
                            {card.author_id === userId &&
                              room?.phase === "writing" && (
                                <button
                                  onClick={() => handleDeleteCard(card.id)}
                                  className="opacity-0 group-hover:opacity-100 text-xs text-red-400 hover:text-red-300 transition-all"
                                >
                                  Delete
                                </button>
                              )}
                            {room?.phase === "voting" && (
                              <button
                                onClick={() => handleVote(card)}
                                className="flex items-center gap-1 px-2 py-1 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
                              >
                                <span>👍</span>
                                <span className="text-xs">{card.votes}</span>
                              </button>
                            )}
                            {room?.phase === "discussion" && card.votes > 0 && (
                              <span className="flex items-center gap-1 px-2 py-1 bg-purple-500/20 rounded-lg text-purple-300">
                                <span>👍</span>
                                <span className="text-xs">{card.votes}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Anonymous toggle */}
        {room?.phase === "writing" && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-3 bg-[#141414] border border-white/10 rounded-full">
            <span className="text-sm text-white/60">Post as:</span>
            <button
              onClick={() => setIsAnonymous(true)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                isAnonymous ? "bg-white/10 text-white" : "text-white/40"
              }`}
            >
              🎭 Anonymous
            </button>
            <button
              onClick={() => setIsAnonymous(false)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                !isAnonymous ? "bg-white/10 text-white" : "text-white/40"
              }`}
            >
              👤 {displayName}
            </button>
          </div>
        )}
      </div>

      {/* Join Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-white/10 rounded-3xl p-8 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-2">Join Retro</h2>
            <p className="text-white/40 mb-6">
              Enter your name to join &quot;{room?.name}&quot;
            </p>

            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-white/30 transition-colors mb-4"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && displayName.trim() && userId) {
                  joinRoom(userId, displayName);
                }
              }}
            />

            <button
              onClick={() => userId && joinRoom(userId, displayName)}
              disabled={!displayName.trim()}
              className="w-full py-3 bg-gradient-to-r from-purple-500 to-emerald-500 text-white font-semibold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              Join Room
            </button>
          </div>
        </div>
      )}

      {/* Envelope Event Modal */}
      {showEnvelope && currentEnvelope && (
        <EnvelopeEventModal
          envelope={currentEnvelope}
          onClose={handleEnvelopeClose}
          onAction={handleEnvelopeAction}
        />
      )}

      {/* Action Items Panel */}
      <ActionItems
        roomId={roomId}
        actionItems={actionItems}
        participants={participants}
        userId={userId}
        isModerator={isModerator}
      />
    </main>
  );
}
