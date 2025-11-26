import { create } from 'zustand'
import { Room, Card, Participant } from '@/types'

interface RetroStore {
  room: Room | null
  cards: Card[]
  participants: Participant[]
  userId: string | null
  
  setRoom: (room: Room | null) => void
  setCards: (cards: Card[]) => void
  addCard: (card: Card) => void
  updateCard: (card: Card) => void
  removeCard: (cardId: string) => void
  setParticipants: (participants: Participant[]) => void
  setUserId: (userId: string) => void
}

export const useRetroStore = create<RetroStore>((set) => ({
  room: null,
  cards: [],
  participants: [],
  userId: null,
  
  setRoom: (room) => set({ room }),
  setCards: (cards) => set({ cards }),
  addCard: (card) => set((state) => ({ cards: [...state.cards, card] })),
  updateCard: (card) => set((state) => ({
    cards: state.cards.map((c) => (c.id === card.id ? card : c))
  })),
  removeCard: (cardId) => set((state) => ({
    cards: state.cards.filter((c) => c.id !== cardId)
  })),
  setParticipants: (participants) => set({ participants }),
  setUserId: (userId) => set({ userId })
}))