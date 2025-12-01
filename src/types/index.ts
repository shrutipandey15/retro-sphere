export interface Room {
  id: string
  name: string
  template: string
  phase: 'writing' | 'voting' | 'discussion' | 'ended'
  created_at: string
  moderator_id: string
  used_envelopes: string[]
  active_envelope: string | null
  reverse_order: boolean
  timer_seconds: number | null
  timer_started_at: string | null
  show_mood_results: boolean
  is_quick_mode: boolean
}

export interface Card {
  id: string
  room_id: string
  column_type: string
  content: string
  author_id: string
  is_anonymous: boolean
  votes: number
  created_at: string
  parent_id: string | null
}

export interface Participant {
  id: string
  room_id: string
  user_id: string
  display_name: string
  is_moderator: boolean
  joined_at: string
  mood: string | null
  avatar: string | null
}

export interface ActionItem {
  id: string
  room_id: string
  content: string
  owner_id: string | null
  owner_name: string | null
  is_done: boolean
  created_at: string
}

export type Template = 'went-well-didnt' | 'start-stop-continue' | 'mad-sad-glad' | '4ls' | 'quick'

export const TEMPLATES: Record<Template, { name: string; columns: string[] }> = {
  'went-well-didnt': {
    name: "What Went Well / What Didn't",
    columns: ['Went Well', "Didn't Go Well", 'Action Items']
  },
  'start-stop-continue': {
    name: 'Start / Stop / Continue',
    columns: ['Start', 'Stop', 'Continue']
  },
  'mad-sad-glad': {
    name: 'Mad / Sad / Glad',
    columns: ['Mad', 'Sad', 'Glad']
  },
  '4ls': {
    name: '4Ls',
    columns: ['Liked', 'Learned', 'Lacked', 'Longed For']
  },
  'quick': {
    name: 'Quick Retro',
    columns: ['Highlight', 'Improve', 'Action']
  }
}

export const AVATAR_IDS = [
  'cat', 'dog', 'rabbit', 'bird', 'turtle', 'fish', 
  'snail', 'bug', 'squirrel', 'rat', 
  
  // Nature
  'paw', 'flower', 'leaf', 'tree', 
  
  // Food
  'apple', 'cherry', 'banana', 'pizza', 'ice-cream',
  
  // Fun
  'ghost', 'bot', 'zap', 'rocket', 'game'
]