export interface EnvelopeEvent {
  id: string
  name: string
  description: string
  icon: string
  action: 'swap-host' | 'swap-question' | 'everyone-answers' | 'skip-question' | 'reverse-order' | 'pick-someone' | 'bonus-time' | 'emoji-only'
}

export const ENVELOPE_EVENTS: EnvelopeEvent[] = [
  {
    id: 'swap-host',
    name: 'Swap Host',
    description: 'A random participant becomes the new moderator!',
    icon: '👑',
    action: 'swap-host'
  },
  {
    id: 'everyone-answers',
    name: 'Everyone Answers',
    description: 'Everyone must add a card to this column within 60 seconds!',
    icon: '🎤',
    action: 'everyone-answers'
  },
  {
    id: 'reverse-order',
    name: 'Reverse Order',
    description: 'Discussion order is now reversed — start from lowest votes!',
    icon: '🔄',
    action: 'reverse-order'
  },
  {
    id: 'pick-someone',
    name: 'Pick Someone',
    description: 'Moderator secretly picks someone to answer the next question.',
    icon: '🎯',
    action: 'pick-someone'
  },
  {
    id: 'bonus-time',
    name: 'Bonus Time',
    description: '+2 minutes added to the current phase!',
    icon: '⏰',
    action: 'bonus-time'
  },
  {
    id: 'emoji-only',
    name: 'Emoji Only',
    description: 'Next 3 cards must be emoji only! 🤐',
    icon: '😜',
    action: 'emoji-only'
  },
  {
    id: 'skip-question',
    name: 'Skip Column',
    description: 'Vote to skip discussing one column entirely!',
    icon: '⏭️',
    action: 'skip-question'
  },
  {
    id: 'swap-question',
    name: 'Mystery Prompt',
    description: 'A random reflection question appears for everyone!',
    icon: '❓',
    action: 'swap-question'
  }
]

export const MYSTERY_PROMPTS = [
  "What's one thing you'd change about our process if you had a magic wand?",
  "Describe the sprint in exactly 3 words.",
  "What surprised you most this sprint?",
  "If our team was a movie, what genre would it be?",
  "What's something small that made your day better this sprint?",
  "Rate the sprint vibe: 🔥 or 🧊?",
  "One word to describe team communication this sprint?",
  "What should we celebrate that we haven't mentioned?"
]

export function getRandomEnvelope(usedIds: string[]): EnvelopeEvent | null {
  const available = ENVELOPE_EVENTS.filter(e => !usedIds.includes(e.id))
  if (available.length === 0) return null
  return available[Math.floor(Math.random() * available.length)]
}

export function getRandomPrompt(): string {
  return MYSTERY_PROMPTS[Math.floor(Math.random() * MYSTERY_PROMPTS.length)]
}

export function shouldTriggerEnvelope(): boolean {
  // 15% chance to trigger
  return Math.random() < 0.15
}