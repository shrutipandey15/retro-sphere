'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { Room } from '@/types'
import { nanoid } from 'nanoid'

export default function DashboardPage() {
  const router = useRouter()
  const supabase = createClient()
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [userEmail, setUserEmail] = useState('')
  const [userId, setUserId] = useState('')
  const [userName, setUserName] = useState('')

  useEffect(() => {
    const fetchDashboardData = async () => {
      // 1. Check Auth
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      
      if (authError || !user) {
        router.push('/login')
        return
      }
      setUserEmail(user.email || '')
      setUserId(user.id)
      // Try to get name from metadata, fallback to email prefix
      setUserName(user.user_metadata?.full_name || user.email?.split('@')[0] || 'Moderator')

      // 2. Fetch User's Rooms
      const { data: roomsData, error: roomsError } = await supabase
        .from('rooms')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false })

      if (roomsError) {
        console.error('Error fetching rooms:', roomsError)
      } else {
        setRooms(roomsData as Room[])
      }
      setLoading(false)
    }

    fetchDashboardData()
  }, [router, supabase])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  // New: Streamlined Create Room Function
  const handleCreateRoom = async () => {
    const roomId = nanoid(10)
    
    // We use the Auth User ID as the moderator_id for consistency
    // This ensures they are recognized as moderator when they land on the page
    const moderatorId = userId 

    // Store credentials to auto-login on the room page
    localStorage.setItem("oderId", moderatorId)
    localStorage.setItem("displayName", userName)
    // Default avatar for quick creation, can be changed later
    localStorage.setItem("userAvatar", '👑') 

    const { error } = await supabase.from("rooms").insert({
      id: roomId,
      name: `${userName}'s Retro`, // Default name
      template: 'went-well-didnt', // Default template
      phase: "writing",
      moderator_id: moderatorId,
      owner_id: userId, // Link to Auth User
      is_quick_mode: false,
    });

    if (error) {
      console.error("Error creating room:", error)
      return
    }

    // Add creator as participant
    await supabase.from("participants").insert({
      room_id: roomId,
      user_id: moderatorId,
      display_name: userName,
      is_moderator: true,
      avatar: '👑',
    });

    router.push(`/room/${roomId}`)
  }

  const handleResumeRoom = (roomId: string) => {
    // When resuming, we ensure local storage matches their identity
    localStorage.setItem("oderId", userId)
    localStorage.setItem("displayName", userName)
    router.push(`/room/${roomId}`)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white">
        <div className="animate-pulse">Loading dashboard...</div>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="flex items-center justify-between mb-12 pb-6 border-b border-white/10">
          <div>
            <h1 className="text-3xl font-bold mb-2">My Retrospectives</h1>
            <p className="text-white/40">Welcome back, {userName} ({userEmail})</p>
          </div>
          <div className="flex gap-4">
            <button
              onClick={handleCreateRoom}
              className="px-4 py-2 bg-gradient-to-r from-purple-500 to-emerald-500 text-white font-semibold rounded-lg hover:opacity-90 transition-opacity"
            >
              + New Retro
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="p-6 bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-2xl">
            <h3 className="text-white/60 text-sm font-medium mb-1">Total Retros</h3>
            <p className="text-4xl font-bold">{rooms.length}</p>
          </div>
          <div className="p-6 bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 rounded-2xl">
            <h3 className="text-white/60 text-sm font-medium mb-1">Active Rooms</h3>
            <p className="text-4xl font-bold text-emerald-400">
              {rooms.filter(r => r.phase !== 'ended').length}
            </p>
          </div>
          <div className="p-6 bg-white/[0.03] border border-white/10 rounded-2xl">
            <h3 className="text-white/60 text-sm font-medium mb-1">Last Retro</h3>
            <p className="text-lg font-medium">
              {rooms.length > 0 
                ? new Date(rooms[0].created_at).toLocaleDateString() 
                : 'N/A'}
            </p>
          </div>
        </div>

        {/* Rooms Grid */}
        <h2 className="text-xl font-semibold mb-6">History</h2>
        
        {rooms.length === 0 ? (
          <div className="text-center py-20 bg-white/[0.02] border border-white/10 rounded-3xl border-dashed">
            <span className="text-4xl block mb-4">📭</span>
            <h3 className="text-lg font-medium mb-2">No retrospectives yet</h3>
            <p className="text-white/40 mb-6">Host your first retro to see it here!</p>
            <button
              onClick={handleCreateRoom}
              className="px-6 py-3 bg-white text-black font-semibold rounded-xl hover:opacity-90 transition-opacity"
            >
              Create Room
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <div 
                key={room.id}
                onClick={() => handleResumeRoom(room.id)}
                className="group p-6 bg-white/[0.03] border border-white/10 rounded-2xl hover:bg-white/[0.05] hover:border-white/20 transition-all cursor-pointer relative overflow-hidden"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-white/5 rounded-xl text-2xl group-hover:scale-110 transition-transform">
                    🎯
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium border ${
                    room.phase === 'ended' 
                      ? 'bg-white/5 border-white/10 text-white/40' 
                      : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400 animate-pulse'
                  }`}>
                    {room.phase === 'ended' ? 'Completed' : 'Live'}
                  </span>
                </div>
                
                <h3 className="text-xl font-bold mb-2 group-hover:text-purple-400 transition-colors">{room.name}</h3>
                <p className="text-sm text-white/40 mb-4">
                  {new Date(room.created_at).toLocaleDateString(undefined, { 
                    year: 'numeric', month: 'long', day: 'numeric' 
                  })}
                </p>
                
                <div className="flex items-center gap-2 text-xs text-white/30 border-t border-white/5 pt-4">
                  <span>Template:</span>
                  <span className="text-white/60 capitalize">{room.template}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}