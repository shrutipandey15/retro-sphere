export interface EnvelopeEvent {
  id: string
  name: string
  description: string
  action: 'swap-host' | 'swap-question' | 'everyone-answers' | 'skip-question' | 'reverse-order' | 'pick-someone' | 'bonus-time' | 'emoji-only' | 'hot-seat'
}

export const ENVELOPE_EVENTS: EnvelopeEvent[] = [
  {
    id: 'hot-seat',
    name: 'The Hot Seat',
    description: 'One lucky person gets a random fun question!',
    action: 'hot-seat'
  },
  {
    id: 'swap-host',
    name: 'Swap Host',
    description: 'A random participant becomes the new moderator!',
    action: 'swap-host'
  },
  {
    id: 'everyone-answers',
    name: 'Everyone Answers',
    description: 'Everyone must add a card to this column within 60 seconds!',
    action: 'everyone-answers'
  },
  {
    id: 'reverse-order',
    name: 'Reverse Order',
    description: 'Discussion order is now reversed, start from lowest votes!',
    action: 'reverse-order'
  },
  {
    id: 'bonus-time',
    name: 'Bonus Time',
    description: '+2 minutes added to the current phase!',
    action: 'bonus-time'
  },
  {
    id: 'emoji-only',
    name: 'Emoji Only',
    description: 'Next 3 cards must be emoji only! 🤐',
    action: 'emoji-only'
  },
  {
    id: 'swap-question',
    name: 'Mystery Prompt',
    description: 'A random reflection question appears for everyone!',
    action: 'swap-question'
  }
]

export const MYSTERY_PROMPTS = [
  "What's one thing you'd change about our process if you had a magic wand?",
  "Describe the sprint in exactly 3 words.",
  "What surprised you most this sprint?",
  "Rate the sprint vibe: Fire or Ice?",
  "One word to describe team communication this sprint?",
  "What should we celebrate that we haven't mentioned?"
]

export const ICEBREAKER_PROMPTS = [
  "If you were a potato, how would you like to be cooked?",
  "What is the strangest habit you have?",
  "If you could have an unlimited supply of one thing, what would it be?",
  "What's the best thing you ate this week?",
  "If you could instantly learn any skill, what would it be?",
  "Show us the most random object within reach of your desk.",
  "If this sprint was a movie genre, what would it be?",
  "Wrong answers only: What does our product actually do?",
  "What song should play every time you enter a room?"
]

export function getRandomEnvelope(usedIds: string[]): EnvelopeEvent | null {
  const available = ENVELOPE_EVENTS.filter(e => !usedIds.includes(e.id))
  if (available.length === 0) return null
  return available[Math.floor(Math.random() * available.length)]
}