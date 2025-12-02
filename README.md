# Retro Sphere

*"Sprint retrospectives that actually feel like a team game."*

👉 **Live Demo:** [https://retro-sphere.vercel.app/](https://retro-sphere.vercel.app/)

---

## ✨ Key Features

* ⚡ **Real-Time Sync:** Built on Supabase for instant updates across all clients.
* ✉️ **Envelope Events:** Random modifiers (Swap Host, Hot Seat, Mystery Question) that gamify the meeting.
* 🎨 **Pro Avatars:** Clean, vector-based avatars (Animals, Nature, Food) for quick identification.
* 🗳️ **Voting & Grouping:** Upvote cards and drag-and-drop to group similar topics (Mobile supported!).
* ⏱️ **Built-in Timer:** Moderator-controlled timer to keep the meeting on track.
* 📥 **Export:** Download summaries in **Markdown** or **PDF** for your documentation.

---

## 🛠️ Tech Stack

| Category  | Technology                       |
| --------- | -------------------------------- |
| Framework | Next.js 15+ (App Router)         |
| Language  | TypeScript                       |
| Styling   | Tailwind CSS v4                  |
| State     | Zustand                          |
| Backend   | Supabase (PostgreSQL + Realtime) |
| Icons     | Lucide React                     |
| Drag&Drop | @hello-pangea/dnd                |
| PDF       | jspdf                            |

---

## 🚀 Getting Started

Follow these steps to run the project locally.

### **Prerequisites**

* Node.js **18+**
* A **Supabase project** (Free tier works great)

### **1. Clone & Install**

```bash
git clone https://github.com/yourusername/retro-sphere.git
cd retro-sphere
npm install
```

---

### **2. Environment Setup**

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

---

### **3. Database Schema**

Run the full SQL below in your **Supabase SQL Editor** to set up tables, RLS policies, and realtime subscriptions.

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE rooms, cards, participants, action_items;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. rooms Table
CREATE TABLE rooms (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  template text NOT NULL,
  phase text NOT NULL DEFAULT 'writing',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  
  -- Foreign keys to auth.users
  moderator_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  owner_id uuid REFERENCES auth.users (id) ON DELETE SET NULL, 
  
  -- Settings
  is_quick_mode boolean DEFAULT FALSE,
  reverse_order boolean DEFAULT FALSE,
  show_mood_results boolean DEFAULT FALSE,
  
  -- Timer fields
  timer_seconds integer,
  timer_started_at timestamp with time zone,

  -- Events
  used_envelopes text[] DEFAULT '{}'::text[],
  active_envelope text
);

-- 2. participants Table
CREATE TABLE participants (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id uuid NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name text NOT NULL,
  is_moderator boolean DEFAULT FALSE,
  joined_at timestamp with time zone NOT NULL DEFAULT now(),
  mood text,
  avatar text,
  
  UNIQUE (room_id, user_id)
);

-- 3. cards Table
CREATE TABLE cards (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id uuid NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  column_type text NOT NULL,
  content text NOT NULL,
  author_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  is_anonymous boolean DEFAULT TRUE,
  votes integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  
  parent_id uuid REFERENCES cards (id) ON DELETE SET NULL
);

-- 4. action_items Table
CREATE TABLE action_items (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id uuid NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  content text NOT NULL,
  is_done boolean DEFAULT FALSE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  
  owner_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  owner_name text
);

-- 3. Row Level Security (RLS) Policies
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE action_items ENABLE ROW LEVEL SECURITY;

-- Rooms
CREATE POLICY "rooms: select all"
ON rooms FOR SELECT USING (true);

CREATE POLICY "rooms: insert and update if owner/moderator"
ON rooms FOR ALL
TO authenticated
USING (auth.uid() = owner_id OR auth.uid() = moderator_id)
WITH CHECK (auth.uid() = owner_id OR auth.uid() = moderator_id);

-- Participants
CREATE POLICY "participants: select all"
ON participants FOR SELECT USING (true);

CREATE POLICY "participants: full access if user"
ON participants FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Cards
CREATE POLICY "cards: select all"
ON cards FOR SELECT USING (true);

CREATE POLICY "cards: full access on own cards"
ON cards FOR ALL
USING (auth.uid() = author_id)
WITH CHECK (auth.uid() = author_id);

-- Action Items
CREATE POLICY "action_items: select all"
ON action_items FOR SELECT USING (true);

CREATE POLICY "action_items: manage by room moderator"
ON action_items FOR ALL
USING (EXISTS (
  SELECT 1 FROM rooms WHERE rooms.id = action_items.room_id AND rooms.moderator_id = auth.uid()
))
WITH CHECK (EXISTS (
  SELECT 1 FROM rooms WHERE rooms.id = action_items.room_id AND rooms.moderator_id = auth.uid()
));
```

---

### **4. Run Locally**

```bash
npm run dev
```

Open your browser at:
**[http://localhost:3000](http://localhost:3000)**

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. **Fork** the repository.
2. Create your feature branch:

   ```bash
   git checkout -b feature/amazing-feature
   ```
3. Commit your changes:

   ```bash
   git commit -m "Add some amazing feature"
   ```
4. Push to your branch:

   ```bash
   git push origin feature/amazing-feature
   ```
5. Open a **Pull Request**.

---

## 📄 License

This project is licensed under the **MIT License**.

---
