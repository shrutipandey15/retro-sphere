# Retro Sphere

*"Sprint retrospectives that actually feel like a team game."*

Retro Sphere is a real-time, interactive retrospective tool designed to make agile ceremonies less boring. It features live syncing, random **Envelope Events** to shake up the flow, and a clean, dark-mode UI.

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

Run the following SQL in your Supabase SQL Editor to set up the necessary tables and policies:

```sql
-- 1. Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE rooms, cards, participants, action_items;

-- 2. Create Tables (Simplified for brevity)
-- ... (Copy full SQL from project source or docs)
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

