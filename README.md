# 🧠 AI-Powered Smart Notes System

A full-stack intelligent notes application with AI auto-classification, semantic search, summarization, and a chat assistant — built with MERN stack + Groq AI.

## Features

- **Structured Notes** — Sections & subsections (Tech → Frontend/Backend/DevOps, DSA, Study, etc.)
- **AI Auto-Classification** — Notes are automatically categorized into the right section/subsection
- **Smart Search** — Keyword + AI semantic search with filters
- **AI Chat Assistant** — Ask questions about your notes, get summaries, revision material
- **Edit via Chat** — Modify notes through natural language commands
- **Rich Text Editor** — Full formatting support with image uploads
- **Suggestions Engine** — Smart recommendations for revision and related topics

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, Zustand, TipTap Editor |
| Backend | Node.js, Express.js, JWT Auth |
| Database | MongoDB (Mongoose ODM) |
| AI | Groq API (Llama 3.3 70B), OpenAI Embeddings (optional) |
| Icons | Lucide React |

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Groq API Key (free at [console.groq.com](https://console.groq.com))
- OpenAI API Key (optional, for semantic search)

### 1. Clone & Install

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Configure Environment

```bash
# Copy example env and fill in your keys
cp server/.env.example server/.env
```

### 3. Run

```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm run dev
```

Open **http://localhost:5173** in your browser.

## Project Structure

```
├── client/                  # React frontend
│   ├── src/
│   │   ├── components/      # UI components
│   │   ├── pages/           # Route pages
│   │   ├── store/           # Zustand stores
│   │   ├── services/        # API service layer
│   │   └── utils/           # Helpers
│   └── ...
├── server/                  # Express backend
│   ├── config/              # DB & app config
│   ├── controllers/         # Route handlers
│   ├── middleware/           # Auth, error handling
│   ├── models/              # Mongoose schemas
│   ├── routes/              # API routes
│   ├── services/            # AI & business logic
│   └── server.js            # Entry point
└── README.md
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/notes` | Get all notes |
| POST | `/api/notes` | Create note (AI auto-classifies) |
| PUT | `/api/notes/:id` | Update note |
| DELETE | `/api/notes/:id` | Delete note |
| GET | `/api/sections` | Get sections tree |
| POST | `/api/sections` | Create section |
| GET | `/api/search?q=` | Search notes |
| POST | `/api/ai/chat` | Chat with notes |
| POST | `/api/ai/summarize` | Summarize notes |
| POST | `/api/ai/classify` | Classify text |
| POST | `/api/ai/modify` | Modify note via chat |
| GET | `/api/ai/suggestions` | Get smart suggestions |

## License

MIT
