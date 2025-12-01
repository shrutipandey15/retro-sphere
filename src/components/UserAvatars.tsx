'use client'

import { 
  // Animals
  Cat, Dog, Rabbit, Bird, Turtle, Fish, Snail, Bug, Squirrel, Rat, PawPrint,
  // Nature
  Flower2, Leaf, TreeDeciduous, 
  // Food
  Apple, Cherry, Banana, Pizza, IceCream2,
  // Fun
  Ghost, Bot, Zap, Rocket, Gamepad2,
  LucideIcon 
} from 'lucide-react'

interface AvatarConfig {
  icon: LucideIcon
  color: string
  bg: string
}

const AVATAR_MAP: Record<string, AvatarConfig> = {
  // --- Animals ---
  'cat':      { icon: Cat,      color: 'text-orange-400',   bg: 'bg-orange-400/20' },
  'dog':      { icon: Dog,      color: 'text-amber-600',    bg: 'bg-amber-600/20' },
  'rabbit':   { icon: Rabbit,   color: 'text-pink-400',     bg: 'bg-pink-400/20' },
  'bird':     { icon: Bird,     color: 'text-sky-400',      bg: 'bg-sky-400/20' },
  'turtle':   { icon: Turtle,   color: 'text-emerald-400',  bg: 'bg-emerald-400/20' },
  'fish':     { icon: Fish,     color: 'text-blue-400',     bg: 'bg-blue-400/20' },
  'snail':    { icon: Snail,    color: 'text-violet-400',   bg: 'bg-violet-400/20' },
  'bug':      { icon: Bug,      color: 'text-lime-400',     bg: 'bg-lime-400/20' },
  'squirrel': { icon: Squirrel, color: 'text-yellow-600',   bg: 'bg-yellow-600/20' },
  'rat':      { icon: Rat,      color: 'text-zinc-400',     bg: 'bg-zinc-400/20' },
  
  // --- Nature ---
  'paw':      { icon: PawPrint,      color: 'text-stone-400',    bg: 'bg-stone-400/20' },
  'flower':   { icon: Flower2,       color: 'text-fuchsia-400',  bg: 'bg-fuchsia-400/20' },
  'leaf':     { icon: Leaf,          color: 'text-green-500',    bg: 'bg-green-500/20' },
  'tree':     { icon: TreeDeciduous, color: 'text-emerald-600',  bg: 'bg-emerald-600/20' },

  // --- Food ---
  'apple':     { icon: Apple,     color: 'text-red-500',      bg: 'bg-red-500/20' },
  'cherry':    { icon: Cherry,    color: 'text-rose-500',     bg: 'bg-rose-500/20' },
  'banana':    { icon: Banana,    color: 'text-yellow-400',   bg: 'bg-yellow-400/20' },
  'pizza':     { icon: Pizza,     color: 'text-orange-500',   bg: 'bg-orange-500/20' },
  'ice-cream': { icon: IceCream2, color: 'text-cyan-400',     bg: 'bg-cyan-400/20' },

  // --- Fun ---
  'ghost':    { icon: Ghost,    color: 'text-indigo-400',   bg: 'bg-indigo-400/20' },
  'bot':      { icon: Bot,      color: 'text-slate-400',    bg: 'bg-slate-400/20' },
  'zap':      { icon: Zap,      color: 'text-purple-400',   bg: 'bg-purple-400/20' },
  'rocket':   { icon: Rocket,   color: 'text-blue-500',     bg: 'bg-blue-500/20' },
  'game':     { icon: Gamepad2, color: 'text-violet-500',   bg: 'bg-violet-500/20' },
}

interface Props {
  avatarId: string | null
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

export default function UserAvatar({ avatarId, size = 'md', className = '' }: Props) {
  const config = AVATAR_MAP[avatarId || 'cat'] || AVATAR_MAP['cat']
  const Icon = config.icon

  const sizeClasses = {
    'sm': 'w-6 h-6 p-1',
    'md': 'w-8 h-8 p-1.5',
    'lg': 'w-12 h-12 p-2.5',
    'xl': 'w-16 h-16 p-3'
  }

  const iconSizes = {
    'sm': 14,
    'md': 18,
    'lg': 24,
    'xl': 32
  }

  return (
    <div className={`${sizeClasses[size]} ${config.bg} rounded-full flex items-center justify-center border border-white/10 ${className}`}>
      <Icon size={iconSizes[size]} className={config.color} strokeWidth={2} />
    </div>
  )
}