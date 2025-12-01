"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useRetroStore } from "@/store/useRetroStore";
import { TEMPLATES, Template, Card, Room, AVATAR_IDS } from "@/types";
import {
  getRandomEnvelope,
  EnvelopeEvent,
  ENVELOPE_EVENTS,
  MYSTERY_PROMPTS,
  ICEBREAKER_PROMPTS
} from "@/types/envelopes";
import EnvelopeEventModal from "@/components/EnvelopeEvent";
import Timer from "@/components/Timer";
import ActionItems from "@/components/ActionItems";
import { ActionItem } from "@/types";
import RetroSummary from '@/components/RetroSummary';
import MoodSelector from '@/components/MoodSelector';
import UserAvatar from "@/components/UserAvatars";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { jsPDF } from "jspdf";
import { 
  Target, 
  Zap, 
  ThumbsUp, 
  Ghost, 
  Flame, 
  Crown, 
  Mic, 
  ArrowLeftRight, 
  Clock, 
  Smile, 
  HelpCircle,
  LucideIcon
} from "lucide-react";

const EVENT_ICONS: Record<string, LucideIcon> = {
  'hot-seat': Flame,
  'swap-host': Crown,
  'everyone-answers': Mic,
  'reverse-order': ArrowLeftRight,
  'bonus-time': Clock,
  'emoji-only': Smile,
  'swap-question': HelpCircle,
  'pick-someone': Target
};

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
  const [isJoining, setIsJoining] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_IDS[0]); // Fixed default
  const [newCardContent, setNewCardContent] = useState<Record<string, string>>({});
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  const [showEnvelope, setShowEnvelope] = useState(false);
  const [currentEnvelope, setCurrentEnvelope] = useState<EnvelopeEvent | null>(null);
  const cardCountRef = useRef(0);

  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);

  let activeEventData = null;
  if (room?.active_envelope) {
    const parts = room.active_envelope.split(':');
    const id = parts[0];
    const eventDef = ENVELOPE_EVENTS.find(e => e.id === id);
    
    if (eventDef) {
      let displayMessage = eventDef.description;
      
      if (id === 'pick-someone' && parts[1]) {
        const targetUser = participants.find(p => p.user_id === parts[1]);
        const targetName = targetUser?.display_name || 'Someone';
        displayMessage = `The chosen one is: ${targetName}!`;
      } 
      else if (id === 'swap-question' && parts[1]) {
        const promptIndex = parseInt(parts[1]);
        displayMessage = `Mystery Question: "${MYSTERY_PROMPTS[promptIndex]}"`;
      }
      else if (id === 'hot-seat' && parts[1] && parts[2]) {
        const targetUser = participants.find(p => p.user_id === parts[1]);
        const promptIndex = parseInt(parts[2]);
        const targetName = targetUser?.display_name || 'Someone';
        const question = ICEBREAKER_PROMPTS[promptIndex];
        
        displayMessage = `${targetName}, answer this: "${question}"`;
      }

      activeEventData = { ...eventDef, displayMessage };
    }
  }

  const handleDismissEvent = async () => {
    const { error } = await supabase.from('rooms').update({ active_envelope: null }).eq('id', roomId);
    if (error) {
      console.error("Dismiss error:", error);
      alert("Failed to dismiss event. Check if you are the moderator.");
    }
  };

  const handleJoinRoom = async () => {
    if (!displayName.trim()) return;
    setIsJoining(true);
    try {
      let { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        const { data: authData, error: authError } = await supabase.auth.signInAnonymously();
        if (authError) throw authError;
        user = authData.user;
      }
      if (!user) throw new Error("Authentication failed");

      const { error } = await supabase.from("participants").insert({
        room_id: roomId,
        user_id: user.id,
        display_name: displayName,
        avatar: selectedAvatar,
        is_moderator: false,
      });

      if (error && error.code !== '23505') throw error;

      setUserId(user.id);
      localStorage.setItem("displayName", displayName);
      localStorage.setItem("userAvatar", selectedAvatar);
      setShowJoinModal(false);
    } catch (err) {
      console.error("Join Error:", err);
      alert("Failed to join room.");
    } finally {
      setIsJoining(false);
    }
  };

  useEffect(() => {
    setIsMounted(true);
    const init = async () => {
      try {
        const { data: roomData, error: roomError } = await supabase
          .from("rooms").select("*").eq("id", roomId).single();

        if (roomError || !roomData) {
          alert("Room not found.");
          router.push("/");
          return;
        }
        setRoom(roomData);

        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          setUserId(user.id);
          const { data: participant } = await supabase
            .from("participants").select("*").eq("room_id", roomId).eq("user_id", user.id).maybeSingle();

          if (participant) {
            setDisplayName(participant.display_name);
            setSelectedAvatar(participant.avatar || AVATAR_IDS[0]);
            setShowJoinModal(false);
          } else {
            setDisplayName(localStorage.getItem("displayName") || "");
            const storedAvatar = localStorage.getItem("userAvatar");
            if (storedAvatar && AVATAR_IDS.includes(storedAvatar)) setSelectedAvatar(storedAvatar);
            setShowJoinModal(true);
          }
        } else {
          setShowJoinModal(true);
        }

        const { data: actionItemsData } = await supabase.from("action_items").select("*").eq("room_id", roomId).order("created_at", { ascending: true });
        if (actionItemsData) setActionItems(actionItemsData);

        const { data: cardsData } = await supabase.from("cards").select("*").eq("room_id", roomId).order("created_at", { ascending: true });
        if (cardsData) {
          setCards(cardsData);
          cardCountRef.current = cardsData.length;
        }

        const { data: participantsData } = await supabase.from("participants").select("*").eq("room_id", roomId);
        if (participantsData) setParticipants(participantsData);

      } catch (err) {
        console.error("Init Error:", err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [roomId, router, setRoom, setCards, setParticipants, setUserId]);

  useEffect(() => {
    if (!roomId) return;
    const roomSubscription = supabase
      .channel(`room-${roomId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `id=eq.${roomId}` }, (payload) => { if (payload.eventType === "UPDATE") setRoom(payload.new as Room); })
      .on("postgres_changes", { event: "*", schema: "public", table: "cards", filter: `room_id=eq.${roomId}` }, (payload) => {
          if (payload.eventType === "INSERT") { addCard(payload.new as Card); cardCountRef.current += 1; } 
          else if (payload.eventType === "UPDATE") { updateCard(payload.new as Card); } 
          else if (payload.eventType === "DELETE") { removeCard(payload.old.id); }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "participants", filter: `room_id=eq.${roomId}` }, (payload) => {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            supabase.from("participants").select("*").eq("room_id", roomId).then(({ data }) => { if (data) setParticipants(data); });
          }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "action_items", filter: `room_id=eq.${roomId}` }, (payload) => {
          if (payload.eventType === "INSERT") setActionItems((prev) => [...prev, payload.new as ActionItem]);
          else if (payload.eventType === "UPDATE") setActionItems((prev) => prev.map((item) => item.id === payload.new.id ? (payload.new as ActionItem) : item));
          else if (payload.eventType === "DELETE") setActionItems((prev) => prev.filter((item) => item.id !== payload.old.id));
      })
      .subscribe();
    return () => { supabase.removeChannel(roomSubscription); };
  }, [roomId, setRoom, addCard, updateCard, removeCard, setParticipants]);

  const handleAddCard = async (columnType: string) => {
    const content = newCardContent[columnType]?.trim();
    if (!content || !userId) return;
    
    if (activeEventData?.id === 'emoji-only' && !/^(\p{Emoji}|\s)+$/u.test(content)) {
      alert('🤐 "Emoji Only" mode is active!');
      return;
    }

    await supabase.from("cards").insert({
      room_id: roomId, column_type: columnType, content, author_id: userId, is_anonymous: isAnonymous,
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

  const onDragEnd = async (result: DropResult) => {
    const { combine, destination, source, draggableId } = result;
    setDraggedCardId(null); 

    if (combine) {
      if (draggableId === combine.draggableId) return;
      await supabase.from("cards").update({ parent_id: combine.draggableId }).eq("id", draggableId);
      return;
    }
    if (destination && destination.droppableId !== source.droppableId) {
      await supabase.from("cards").update({ column_type: destination.droppableId }).eq("id", draggableId);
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
    let newTimerSeconds = room?.timer_seconds;
    let newTimerStart = room?.timer_started_at;
    let activeEnvelopeId = envelope.id;

    if (envelope.action === 'pick-someone') {
      const candidates = participants.filter(p => !p.is_moderator);
      const target = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : participants[0];
      activeEnvelopeId = `${envelope.id}:${target.user_id}`;
    } else if (envelope.action === 'swap-question') {
      const promptIndex = Math.floor(Math.random() * MYSTERY_PROMPTS.length);
      activeEnvelopeId = `${envelope.id}:${promptIndex}`;
    } else if (envelope.action === 'hot-seat') {
      const candidates = participants.filter(p => !p.is_moderator);
      const target = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : participants[0];
      const promptIndex = Math.floor(Math.random() * ICEBREAKER_PROMPTS.length);
      activeEnvelopeId = `${envelope.id}:${target.user_id}:${promptIndex}`;
    } else if (envelope.action === 'bonus-time') {
      newTimerSeconds = (room?.timer_seconds || 0) + 120;
      if (!room?.timer_started_at) newTimerStart = new Date().toISOString();
    } else if (envelope.action === 'everyone-answers') {
      newTimerSeconds = 60;
      newTimerStart = new Date().toISOString();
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

  const stripEmojis = (str: string) => {
    return str
      .replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF])/g, '')
      .replace(/\s+/g, ' ') 
      .trim();
  };

  const exportMarkdown = () => {
    const template = TEMPLATES[room?.template as Template] || TEMPLATES['went-well-didnt'];
    let markdown = `# ${room?.name} - Retro Summary\n\n`;
    markdown += `**Date:** ${new Date().toLocaleDateString()}\n\n`;
    
    template.columns.forEach(column => {
      const columnCards = cards.filter(c => c.column_type === column && !c.parent_id);
      markdown += `### ${column}\n`;
      columnCards.sort((a, b) => b.votes - a.votes).forEach(card => {
        markdown += `- ${card.content}${card.votes > 0 ? ` (+${card.votes})` : ''}\n`;
      });
      markdown += '\n';
    });
    
    markdown += `## Action Items\n\n`;
    actionItems.forEach(item => {
      markdown += `- [${item.is_done ? 'x' : ' '}] ${item.content}${item.owner_name ? ` → ${item.owner_name}` : ''}\n`;
    });

    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${room?.name?.replace(/\s+/g, '-').toLowerCase()}-retro.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    if (!room) return;
    const doc = new jsPDF();
    const template = TEMPLATES[room.template as Template] || TEMPLATES['went-well-didnt'];
    const margin = 20;
    let y = 20;

    const checkPageBreak = (heightNeeded: number) => {
      if (y + heightNeeded > 280) {
        doc.addPage();
        y = 20;
      }
    };

    doc.setFontSize(20);
    doc.text(`${stripEmojis(room.name)} - Retro Summary`, margin, y);
    y += 10;

    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, margin, y);
    y += 15;

    doc.setTextColor(0);

    template.columns.forEach(column => {
      checkPageBreak(20);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(column, margin, y);
      y += 8;

      doc.setFontSize(12);
      doc.setFont("helvetica", "normal");

      const columnCards = cards
        .filter(c => c.column_type === column && !c.parent_id)
        .sort((a, b) => b.votes - a.votes);

      if (columnCards.length === 0) {
        doc.setTextColor(150);
        doc.text("(No cards)", margin + 5, y);
        doc.setTextColor(0);
        y += 8;
      }

      columnCards.forEach(card => {
        const cleanContent = stripEmojis(card.content);
        if (!cleanContent) return; 

        const text = `• ${cleanContent} ${card.votes > 0 ? `(+${card.votes})` : ''}`;
        const splitText = doc.splitTextToSize(text, 170); 
        const blockHeight = (splitText.length * 6) + 2;
        
        checkPageBreak(blockHeight);
        doc.text(splitText, margin + 5, y);
        y += blockHeight;
      });
      y += 5;
    });

    checkPageBreak(30);
    y += 5;
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Action Items", margin, y);
    y += 8;

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");

    if (actionItems.length === 0) {
      doc.setTextColor(150);
      doc.text("(No action items)", margin + 5, y);
    } else {
      actionItems.forEach(item => {
        const cleanContent = stripEmojis(item.content);
        if (!cleanContent) return;

        const status = item.is_done ? "[DONE]" : "[TODO]";
        const owner = item.owner_name ? ` -> ${stripEmojis(item.owner_name)}` : "";
        const text = `${status} ${cleanContent}${owner}`;
        
        const splitText = doc.splitTextToSize(text, 170);
        const blockHeight = (splitText.length * 6) + 2;

        checkPageBreak(blockHeight);
        doc.text(splitText, margin + 5, y);
        y += blockHeight;
      });
    }

    doc.save(`${stripEmojis(room.name).replace(/\s+/g, '-').toLowerCase()}-retro.pdf`);
  };

  if (loading || !isMounted) return <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">Loading...</div>;

  const template = TEMPLATES[room?.template as Template] || TEMPLATES["went-well-didnt"];
  const isModerator = room?.moderator_id === userId;
  const isDragEnabled = room?.phase === 'voting';

  if (room?.phase === 'ended') {
    return (
      <RetroSummary 
        room={room} 
        cards={cards} 
        participants={participants} 
        actionItems={actionItems} 
        usedEnvelopes={room.used_envelopes || []} 
        onExportMarkdown={exportMarkdown} 
        onExportPdf={exportPdf} 
        onBackToBoard={() => changePhase('discussion')} 
      />
    );
  }

  const ActiveEventIcon = activeEventData ? (EVENT_ICONS[activeEventData.id] || Zap) : Zap;

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white">
      <header className="border-b border-white/10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Target className="text-purple-400" size={28} />
            <div><h1 className="font-bold text-lg">{room?.name}</h1><p className="text-sm text-white/40">{template.name}</p></div>
          </div>
          {room?.is_quick_mode && (
            <div className="bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-b border-amber-500/30 px-6 py-2 rounded-full">
              <div className="flex items-center gap-2 text-amber-400">
                <Zap size={16} fill="currentColor" />
                <span className="text-sm font-medium">Quick Retro Mode</span>
              </div>
            </div>
          )}
          <div className="flex items-center gap-4">
            <Timer roomId={roomId} timerSeconds={room?.timer_seconds ?? null} timerStartedAt={room?.timer_started_at ?? null} isModerator={isModerator} />
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10">
              <span className="text-sm capitalize">{room?.phase}</span>
            </div>
            
            <div className="flex -space-x-2">
              {participants.slice(0, 5).map((p) => (
                <div key={p.id} title={p.display_name}>
                  <UserAvatar avatarId={p.avatar} size="md" />
                </div>
              ))}
              {participants.length > 5 && <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-xs border-2 border-[#0a0a0a]">+{participants.length - 5}</div>}
            </div>

            <button onClick={copyInviteLink} className="px-4 py-2 text-sm bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors">Copy Link</button>
            {isModerator && (
              <>
                <div className="h-8 w-px bg-white/10 mx-2" />
                <button onClick={triggerRandomEnvelope} className="px-4 py-2 text-sm bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors">🎁 Event</button>
                <select 
                  value={room?.phase} 
                  onChange={(e) => changePhase(e.target.value)} 
                  className="px-4 py-2 text-sm bg-white/5 border border-white/10 rounded-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                >
                  <option value="writing" className="bg-[#141414] text-white">✍️ Writing</option>
                  <option value="voting" className="bg-[#141414] text-white">🗳️ Voting</option>
                  <option value="discussion" className="bg-[#141414] text-white">💬 Discussion</option>
                  <option value="ended" className="bg-[#141414] text-white">✅ Ended</option>
                </select>
              </>
            )}
          </div>
        </div>
      </header>

      {activeEventData && (
        <div className="w-full py-3 px-4 flex items-center justify-center gap-3 animate-slide-down bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border-b border-amber-500/20 relative z-10">
          <ActiveEventIcon className="text-amber-400 animate-bounce" size={24} />
          <div className="text-center">
            <p className="font-bold text-amber-200">{activeEventData.name} Active!</p>
            <p className="text-sm text-white/70">{activeEventData.displayMessage}</p>
          </div>
          {isModerator && (
            <button 
              onClick={handleDismissEvent} 
              className="ml-4 px-3 py-1 text-xs bg-white/10 hover:bg-white/20 rounded-full transition-colors cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      <div className="max-w-7xl mx-auto p-6">
        <MoodSelector roomId={roomId} oderId={userId || ''} participants={participants} currentMood={participants.find(p => p.user_id === userId)?.mood || null} showResults={room?.show_mood_results || false} isModerator={isModerator} />
        
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${template.columns.length}, 1fr)` }}>
            {template.columns.map((column) => {
              const columnCards = cards.filter((c) => c.column_type === column && !c.parent_id)
                .sort((a, b) => room?.phase === "discussion" ? (room?.reverse_order ? a.votes - b.votes : b.votes - a.votes) : 0);
              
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
                  
                  <Droppable droppableId={column} isCombineEnabled={isDragEnabled}>
                    {(provided) => (
                      <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-3 min-h-[200px]">
                        {columnCards.map((card, index) => {
                          const author = participants.find((p) => p.user_id === card.author_id);
                          const childCards = cards.filter(c => c.parent_id === card.id);
                          const isStack = childCards.length > 0;
                          const isExpanded = expandedCardId === card.id;

                          return (
                            <Draggable 
                              key={card.id} 
                              draggableId={card.id} 
                              index={index} 
                              isDragDisabled={!isDragEnabled}
                            >
                              {(provided, snapshot) => (
                                <div
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  {...provided.dragHandleProps}
                                  style={{ ...provided.draggableProps.style }}
                                  className={`group p-4 bg-white/[0.03] border border-white/10 rounded-xl transition-colors hover:bg-white/[0.05] ${snapshot.isDragging ? 'opacity-50 ring-2 ring-purple-500' : ''}`}
                                >
                                  <div className="flex justify-between items-start mb-2">
                                    <p className="text-sm select-text">{room?.phase === 'writing' && card.author_id !== userId ? 'Blurry text...' : card.content}</p>
                                    {isStack && (
                                      <button 
                                        onClick={() => setExpandedCardId(isExpanded ? null : card.id)}
                                        className="px-2 py-0.5 text-xs bg-purple-500/20 text-purple-300 rounded-full hover:bg-purple-500/30"
                                      >
                                        {isExpanded ? 'Collapse' : `+${childCards.length}`}
                                      </button>
                                    )}
                                  </div>

                                  <div className="flex items-center justify-between mt-2">
                                    <span className="text-xs text-white/30 flex items-center gap-1">
                                      {card.is_anonymous ? <div className="flex items-center gap-1"><Ghost size={12} className="text-white/50" /> Anonymous</div> : <div className="flex items-center gap-1"><UserAvatar avatarId={author?.avatar || null} size="sm" /> {author?.display_name}</div>}
                                    </span>
                                    <div className="flex items-center gap-2">
                                      {card.author_id === userId && room?.phase === "writing" && (
                                        <button onClick={() => handleDeleteCard(card.id)} className="text-xs text-red-400 opacity-0 group-hover:opacity-100">Delete</button>
                                      )}
                                      {room?.phase === "voting" && (
                                        <button onClick={() => handleVote(card)} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10">
                                          <ThumbsUp size={12} />
                                          <span className="text-xs">{card.votes}</span>
                                        </button>
                                      )}
                                      {room?.phase === "discussion" && card.votes > 0 && (
                                        <span className="flex items-center gap-1 px-2 py-1 bg-purple-500/20 rounded-lg text-purple-300">
                                          <ThumbsUp size={12} />
                                          <span className="text-xs">{card.votes}</span>
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {isExpanded && isStack && (
                                    <div className="mt-3 pl-3 border-l-2 border-white/10 space-y-2">
                                      {childCards.map(child => {
                                        const childAuthor = participants.find(p => p.user_id === child.author_id);
                                        return (
                                          <div key={child.id} className="p-2 bg-white/5 rounded-lg">
                                            <div className="flex justify-between items-start">
                                              <p className="text-xs text-white/80">{child.content}</p>
                                              <button onClick={() => handleUngroup(child.id)} className="text-[10px] text-red-400 hover:text-red-300 ml-2">⏏</button>
                                            </div>
                                            <span className="text-[10px] text-white/30 block mt-1 flex items-center gap-1">
                                               {child.is_anonymous ? <Ghost size={10} /> : <><UserAvatar avatarId={childAuthor?.avatar || null} size="sm" /> {childAuthor?.display_name}</>}
                                            </span>
                                          </div>
                                        )
                                      })}
                                    </div>
                                  )}
                                </div>
                              )}
                            </Draggable>
                          );
                        })}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              );
            })}
          </div>
        </DragDropContext>
        
        {room?.phase === "writing" && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-3 bg-[#141414] border border-white/10 rounded-full shadow-lg z-30">
            <span className="text-sm text-white/60">Post as:</span>
            <button onClick={() => setIsAnonymous(true)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors flex items-center gap-2 ${isAnonymous ? "bg-white/10 text-white" : "text-white/40"}`}>
              <Ghost size={14} /> Anonymous
            </button>
            <button onClick={() => setIsAnonymous(false)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors flex items-center gap-2 ${!isAnonymous ? "bg-white/10 text-white" : "text-white/40"}`}>
              <UserAvatar avatarId={selectedAvatar} size="sm" /> {displayName}
            </button>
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
                  {AVATAR_IDS.map((id) => (
                    <button
                      key={id}
                      onClick={() => setSelectedAvatar(id)}
                      className={`rounded-full transition-all hover:scale-110 ${selectedAvatar === id ? 'ring-2 ring-white scale-110' : 'opacity-60 hover:opacity-100'}`}
                    >
                      <UserAvatar avatarId={id} size="md" />
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={handleJoinRoom} disabled={!displayName.trim() || isJoining} className="w-full py-3 bg-gradient-to-r from-purple-500 to-emerald-500 text-white rounded-xl font-bold disabled:opacity-50">
                {isJoining ? "Joining..." : "Join Room"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEnvelope && currentEnvelope && <EnvelopeEventModal envelope={currentEnvelope} onClose={handleEnvelopeClose} onAction={handleEnvelopeAction} />}
      <ActionItems roomId={roomId} actionItems={actionItems} participants={participants} userId={userId} isModerator={isModerator} />
    </main>
  );
}