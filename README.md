<div align="center">

# 🌌 NOVA AI — Next-Gen AI Productivity Command Center

**An advanced, multi-modal AI productivity platform and developer workspace featuring a Vibrant Neo-Glass aesthetic, real-time intelligence, direct Google OAuth, Supabase Cloud PostgreSQL, and local-first resilience.**

*Created with passion by **[Rohan Mondal](https://github.com/rohanmondal)***

---

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![JavaScript](https://img.shields.io/badge/Vanilla_JS-ES6%2B-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-2.5_Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![Google OAuth](https://img.shields.io/badge/Google_OAuth-2.0-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://cloud.google.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

[Live Demo](http://localhost:3000/) • [Features](#-core-features) • [Architecture](#-system-architecture) • [Quick Start](#-quick-start) • [Database](#-supabase-database-schema) • [API Reference](#-api-endpoints) • [Deployment](#-deployment)

</div>

---

## 📖 Overview

**NOVA AI** is a full-stack, local-first web application designed to unify everyday engineering, creative ideation, and business productivity into a tactile, distraction-free environment. 

Unlike conventional flat or dark dashboards, NOVA AI introduces a signature **Vibrant Neo-Glass (Neumorphism + Frosted Glassmorphism)** design system:
- **Soft Pearl Ice-Blue Base (`#eef3fb`)** accented by subtle, diffused background **Aurora mesh blobs** (`#00d2ff`, `#4f46e5`, `#9333ea`, `#f43f5e`).
- **Semi-Translucent Frosted Panels (`rgba(255, 255, 255, 0.65)`)** with `backdrop-filter: blur(20px) saturate(180%)`.
- **Tactile Dual Drop Shadows:** Crisp top-left pure white outer glow paired with colorful tinted blue-violet bottom-right depth.
- **Specular Glass Edges:** 1.5px refractive gradient borders transitioning from pure white specular reflections to translucent iridescent rims.
- **Concave Inset Input Sheens:** Carved inward composer pills and search fields providing physical tactile feedback.

---

## ✨ Core Features

### 1. 🔑 Direct Google OAuth & Dual-Mode Authentication
- **"Continue with Google" One-Click Login:** Native Google OAuth powered by Supabase Auth with automatic profile sync (name, email, avatar).
- **Email & Password Authentication:** Standard login and signup with secure `bcryptjs` password hashing and signed JSON Web Tokens (`jsonwebtoken`).
- **Zero-Lockout Guest Mode:** Opens immediately into a functional guest profile (*"Rohan Mondal"*) if offline or unauthenticated, avoiding redirect loops.
- **Session Auto-Hydration:** Seamlessly validates tokens on load and synchronizes user data with the cloud.

### 2. ⚡ Supabase Cloud PostgreSQL Persistence
- **Dedicated PostgreSQL Database:** Robust relational persistence with 5 core tables (`users`, `conversations`, `websites`, `videos`, `memories`).
- **Real-Time Synchronized State:** Instant synchronization of chats, website studio drafts, videos, and personalized AI memory.
- **Local-First Fallback:** Automatic disk fallback (`data/local_db.json`) when offline, ensuring zero data loss even without network connectivity.

### 3. 💬 AI Chat & Long-Term Memory Engine
- **Multi-Turn Context Streaming:** Maintains recent conversational history and streams natural, formatted responses without robotic boilerplate.
- **Automatic Memory Extraction:** Passively extracts and remembers user preferences, active project titles, personal goals, and career roles across sessions.
- **Gemini Quick-Action Cards:** Clickable prompt chips (*Code with NOVA*, *Ideate SaaS Ideas*, *Daily Schedule*, *Multi-Page Website Studio*) that instantly scaffold requests into the chat stream.

### 4. 🗂️ Segmented Dual-Pane Navigation
- **`[ Chat ]` Tab:** Dedicated conversation management featuring real-time client-side thread search, instant `+ New Chat` generation, and recent chat history with timestamps.
- **`[ Mode ]` Tab:** Clean 12-tool workspace launcher routing between AI Chat, AI Studio, Web Studio, Daily Planner, Tasks, Prompt Library, Cloud Sync, and Settings.

### 5. 🌐 AI Multi-File Website Studio
- **Full-Stack Site Generation:** Generates comprehensive multi-file website projects (`index.html`, `about.html`, `styles.css`, `README.md`) based on plain-text descriptions.
- **Interactive Sandboxed Preview:** Renders generated websites directly within an isolated iframe with client-side multi-page routing interception.
- **Deterministic Auto-Repair:** Validates HTML structure and injects fallback styling to ensure every generation renders flawlessly.
- **Direct ZIP Export:** Download generated projects ready for production deployment.

### 6. 📅 AI Daily Productivity Planner
- **Structured Schedule Blocks:** Converts broad goals or daily tasks into timed, prioritized focus blocks (Deep Work, AI Collaboration, Execution Sprint, QA, Wrap-up).
- **Interactive Timeline:** Dynamic status toggling and local state persistence.

### 7. 📄 AI Creative Studio & Document Generator
- Generates polished, publication-ready documents including **Executive Resumes**, **Cover Letters**, **Project Proposals**, and **Business Communications**.

### 8. 🎨 Multi-Modal Media & Diagram Suite
- **AI Image Generation:** High-resolution visual synthesis powered by Pollinations AI.
- **AI Video Studio:** Text-to-video workflow pre-configured for Hugging Face inference pipelines.
- **AI Diagram & Flowchart Studio (Dedicated Mode):** Standalone visual workspace in the **Mode** menu supporting 10 diagram types (Flowchart, Org Chart, Sequence, ER Diagram, Mindmap, Class, State, Gantt Timeline, Pie, Git Graph), 1-click Templates, 5 Visual Themes, live editable Mermaid Code view, AI Follow-up Refinements, Recent Diagrams history, Zoom/Fullscreen controls, and high-DPI original-aspect **PNG**, **SVG**, and **PDF** export.

### 9. 🚀 Power Workspace Expansion (14 Modular Upgrades)
- **ChatGPT & Gemini Interactive Live Canvas:** Click **▶ Preview Live** on any HTML, CSS, JS, React/JSX, SVG, or Mermaid block (with automatic sibling HTML+CSS+JS bundling) to open a zero-clipping split-screen or fullscreen workspace featuring **Preview**, live editable **Code**, sandbox **Console** logs, **Desktop/Mobile** toggles, **Download**, and **✨ Edit** AI refinement.
- **Custom AI Personas (Gems):** Switch personas via the **`Gem:`** selector pill, the welcome screen **💎 AI Gems** quick-chips, **`💎 + New Gem`** above the composer, or `Ctrl+K` (`Switch AI Persona / Gem` / `Create Custom AI Gem`), with built-in experts (`🔍 Code Reviewer`, `🚀 Startup Coach`, `🎓 Exam Tutor`) and cloud-synced custom Gems.
- **Knowledge Vault (RAG Lite):** Upload `.txt`, `.md`, `.csv`, or `.json` reference documents and toggle **📚 Knowledge Vault** in chat for grounded answers.
- **ChatGPT & Gemini-Style Live Web Search:** Three-state **🌐 Web (`Auto` / `Always On` / `Off`)** search engine with automatic intent detection for live news, prices, current facts, and link requests. Features clickable Markdown `[Title](url)` & bare link rendering, inline domain citation pills with hover previews, Gemini-style *"Searched for"* query chips, a slide-over **Sources Drawer** with site favicons, and an automatic **Verified Links** fallback guarantee powered by Tavily, Serper, or zero-key DuckDuckGo + Wikipedia.
- **✨ Magic Prompt Enhancer:** Rewrites short prompts into studio-grade specifications directly inside Chat, Website, and Video composers.
- **Smart Notes Workspace:** Full markdown notes manager with inline AI Assist (*Summarize*, *Expand*, *Polish Grammar*, *Extract Tasks*).
- **Deep Work Focus Timer & Web Audio Soundscape:** Pomodoro timer with synthesized Rain, Brown Noise, and Nebula Pad focus audio + live Insights tracking.
- **Voice-to-Tasks Summarizer:** Dictate or paste meeting transcripts and extract concrete action items directly into your Tasks list.
- **Shareable Read-Only Chats & One-Click Published Websites:** Publish conversations (`/share?id=...`) and sandboxed website previews (`/preview?id=...`).
- **Dark Nebula Theme & Encrypted BYOK:** Instant **Aurora Light / Dark Nebula** theme toggle plus **AES-256-GCM encrypted** Bring-Your-Own-API-Key support in Settings.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
  User(("User"))

  subgraph BrowserExperience ["Browser Experience"]
    Dashboard["Productivity Dashboard [dashboard.js]"]
    Login["Login & Google OAuth [login.js]"]
    BrowserState[("Browser State [localStorage]")]
    Dashboard -->|"persists state"| BrowserState
  end

  User -->|"clicks Google Sign-in / Email"| Login
  User -->|"interacts with workspace"| Dashboard

  subgraph SupabaseAuthEngine ["Supabase Auth & OAuth Gateway"]
    GoogleCloud["Google Cloud OAuth 2.0"]
    SupabaseAuth["Supabase Auth Service"]
    Login -->|"redirects to OAuth"| GoogleCloud
    GoogleCloud -->|"returns callback tokens"| SupabaseAuth
    SupabaseAuth -->|"hydrates session"| Login
  end

  subgraph APIWorkflows ["API Workflows (Serverless)"]
    AuthAPI["Authentication API [auth.js]"]
    SyncAPI["Data Sync API [sync.js]"]
    AiAPI["AI Actions API [ai.js]"]
  end

  Login -->|"calls login / oauth_sync"| AuthAPI
  Dashboard -->|"requests AI actions"| AiAPI
  Dashboard -->|"syncs conversations & sites"| SyncAPI

  subgraph PersistenceLayer ["Persistence Tier"]
    SupabaseAdapter["Supabase Adapter [supabase.js]"]
    SupabaseDB[("Supabase PostgreSQL Database")]
    LocalStore[("Local File DB [localStore.js]")]
    MongoBackup[("MongoDB Atlas (Optional)")]
  end

  AuthAPI --> SupabaseAdapter
  SyncAPI --> SupabaseAdapter
  AiAPI --> SupabaseAdapter

  SupabaseAdapter -->|"primary CRUD"| SupabaseDB
  SupabaseAdapter -.->|"offline fallback"| LocalStore
  SupabaseAdapter -.->|"legacy backup"| MongoBackup

  subgraph AIModelServers ["AI & External Providers"]
    GeminiFlash["Google Gemini 2.5 Flash"]
    Pollinations["Pollinations AI Images"]
  end

  AiAPI --> GeminiFlash
  AiAPI --> Pollinations
```

### Component Breakdown
| Layer | Component | File Reference | Primary Responsibility |
| :--- | :--- | :--- | :--- |
| **Browser Experience** | Productivity Dashboard | [`dashboard.js`](dashboard.js) | UI state management, chat streaming, theme rendering, event orchestration |
| | Login Interface | [`login.js`](login.js) | Google OAuth integration via Supabase JS SDK, credential validation, JWT storage |
| | Browser State | `localStorage` | Client-side caching of chats, active projects, tasks, and auth tokens |
| **API Workflows** | Authentication API | [`api/auth.js`](api/auth.js) | Google `oauth_sync`, email signup, login, bcrypt verification, JWT signing |
| | Data Sync API | [`api/sync.js`](api/sync.js) | Real-time synchronization of conversations, multi-file websites, and videos |
| | AI Actions API | [`api/ai.js`](api/ai.js) | Central dispatcher for chat, planner, documents, websites, images, and video |
| **Persistence Tier** | Supabase Adapter | [`api/_utils/supabase.js`](api/_utils/supabase.js) | Serverless Supabase PostgreSQL client handling all 5 application tables |
| | Token Verification | [`api/_utils/auth.js`](api/_utils/auth.js) | Bearer JWT verification and authorization header inspection |
| | Offline Local Store | [`api/_utils/localStore.js`](api/_utils/localStore.js) | Resilient local JSON database fallback when offline |

---

## 🗄️ Supabase Database Schema

NOVA AI utilizes 5 production PostgreSQL tables in Supabase:

```sql
-- 1. Users Table
create table if not exists public.users (
  id text primary key,
  name text not null,
  email text unique not null,
  password text not null,
  created_at timestamp with time zone default now()
);

-- 2. Conversations Table
create table if not exists public.conversations (
  id text primary key,
  user_id text not null,
  title text default 'New Conversation',
  messages jsonb default '[]'::jsonb,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- 3. Websites Table
create table if not exists public.websites (
  id text primary key,
  user_id text not null,
  name text default 'Untitled Project',
  prompt text default '',
  website_type text default 'Modern Website',
  html text default '',
  files jsonb default '{}'::jsonb,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- 4. Videos Table
create table if not exists public.videos (
  id text primary key,
  user_id text not null,
  prompt text default '',
  video_url text default '',
  aspect_ratio text default '16:9',
  duration integer default 5,
  model text default 'standard',
  created_at timestamp with time zone default now()
);

-- 5. Memories Table
create table if not exists public.memories (
  id text primary key,
  user_id text not null,
  category text default 'general',
  content text not null,
  created_at timestamp with time zone default now()
);
```

---

## 📂 Project Structure

```text
nova-ai/
├── api/                           # Serverless API endpoints
│   ├── _lib/
│   │   ├── gemini.js              # AI fallback orchestrator & local engine
│   │   └── websiteBuilder.js      # Multi-file web generator & HTML validator
│   ├── _models/                   # Mongoose Schemas (optional secondary DB)
│   ├── _utils/
│   │   ├── auth.js                # JWT token verification
│   │   ├── db.js                  # MongoDB connector
│   │   ├── localStore.js          # File-backed offline database fallback
│   │   └── supabase.js            # Supabase PostgreSQL adapter (Primary DB)
│   ├── ai.js                      # Central AI action dispatcher
│   ├── auth.js                    # Auth gateway (login, signup, oauth_sync, me)
│   └── sync.js                    # State synchronization for chats, sites, videos
├── data/
│   └── local_db.json              # Local persistent offline database
├── config.js                      # Client runtime backend configuration
├── dashboard.html                 # Main Neo-Glass Command Center UI
├── dashboard.js                   # Client state management, chat streaming, UI logic
├── index.html                     # Landing & presentation entry
├── login.html                     # Authentication page with Google OAuth button
├── login.js                       # Auth submission & Supabase OAuth handler
├── package.json                   # Dependencies & npm scripts
├── README.md                      # Complete project documentation
├── server.js                      # Unified local Node.js development server
├── styles.css                     # Neo-Glass & Neumorphism design system
└── vercel.json                    # Vercel production deployment configuration
```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** (v18.0.0 or higher recommended)
- **npm** (v9.0.0 or higher)

### 1. Clone or Extract
```bash
git clone https://github.com/mondalshefali1982-create/NOVA-AI.git
cd NOVA-AI
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment
Create a `.env` file in the root directory (see [`.env.example`](.env.example)):
```env
PORT=3000
GOOGLE_API_KEY=your_gemini_api_key_here
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_publishable_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_secret_key
JWT_SECRET=your_custom_jwt_secret_key
```

### 4. Run the Server
```bash
npm start
```

### 5. Access the Platform
- **Command Center Dashboard:** [http://localhost:3000/](http://localhost:3000/) or [http://localhost:3000/dashboard](http://localhost:3000/dashboard)
- **Authentication Gateway:** [http://localhost:3000/login](http://localhost:3000/login)

---

## 🔌 API Endpoints

### Authentication (`/api/auth`)
| Method | Action | Description | Sample Body |
| :--- | :--- | :--- | :--- |
| `POST` | `oauth_sync` | Synchronizes Google OAuth user & issues JWT | `{ "action": "oauth_sync", "email": "...", "name": "...", "userId": "..." }` |
| `POST` | `signup` | Registers new email user & issues JWT | `{ "action": "signup", "name": "...", "email": "...", "password": "..." }` |
| `POST` | `login` | Validates credentials & issues JWT | `{ "action": "login", "email": "...", "password": "..." }` |
| `POST` | `me` | Validates session Bearer token | `{ "action": "me" }` (with `Authorization: Bearer <token>`) |
| `POST` | `logout` | Clears user session | `{ "action": "logout" }` |

### Core AI Engine (`/api/ai`)
| Action | Description | Key Parameters |
| :--- | :--- | :--- |
| `chat` | Multi-turn AI chat with Personas, Knowledge Vault & Smart Web Search (`Auto`/`On`/`Off`) | `message`, `history`, `personaPrompt`, `webSearch`, `webSearchMode`, `useKnowledge` |
| `enhance_prompt` | Rewrites short prompts into studio-grade specifications | `prompt`, `target` (`chat`, `website`, `video`) |
| `voice_summarize` | Summarizes voice braindumps into tasks | `transcript` |
| `note_assist` | Inline AI assist for Smart Notes | `mode` (`summarize`, `expand`, `fix`, `tasks`), `content` |
| `diagram` | Generates valid Mermaid.js architecture & flowchart syntax | `prompt`, `diagramType` |
| `website` | Multi-page HTML/CSS/JS generation | `prompt`, `existingHtml` (optional), `editPrompt` (optional) |
| `planner` | Structured daily productivity schedule | `input` (day focus / goal) |
| `document` | Professional business writing | `type` (`resume`, `cover letter`, `proposal`), `input` |
| `image` | Visual synthesis via Pollinations AI | `prompt` |
| `video` | Video generation pipeline handoff | `prompt`, `model`, `aspectRatio`, `duration` |

### Cloud & Local Synchronization (`/api/sync`)
| Method | Query / Action | Description |
| :--- | :--- | :--- |
| `GET` | `?action=conversation` | Retrieves active user's conversation threads |
| `GET` | `?action=website` | Retrieves saved website studio projects |
| `GET` | `?action=video` | Retrieves generated video records |
| `GET` | `?action=persona` / `note` / `knowledge` | Retrieves custom AI Gems, Smart Notes, or Knowledge Vault docs |
| `GET` | `?action=public_share&id=...` | Public read-only fetch for shared chats & published previews |
| `POST` | `action: "conversation" \| "website" \| "video" \| "persona" \| "note" \| "knowledge"` | Authenticated CRUD sync (`subAction: "upsert" \| "delete"`) |
| `POST` | `action: "share"` | Creates public read-only chat or sandboxed website preview snapshot |

---

## 🛡️ Security Architecture & Comprehensive Audit

NOVA AI has undergone an exhaustive 30-category defensive security audit covering access control, injection defenses, cryptographic session management, network policies, and configuration hygiene.

- **Cryptographic OAuth 2.0 Identity Enforcement:** The `/api/auth` gateway verifies authentic Supabase OAuth access tokens directly on the backend via `supabase.auth.getUser(token)`, eliminating client-side identity spoofing and account takeover vectors.
- **Strict JWT Key Management:** Enforces signed JSON Web Tokens using cryptographic 256-bit secrets and explicit `HS256` algorithm pinning in `jwt.verify()`.
- **Sensitive File Shielding:** The static delivery pipeline in `server.js` strictly isolates the public root, returning `403 Forbidden` for dotfiles (`.env`, `.git`), internal scripts (`server.js`, `package.json`), and database storage (`data/`).
- **Stored & DOM XSS Neutralization:** The custom markdown engine in `dashboard.js` automatically escapes raw HTML entities prior to markdown syntax compilation, rendering user and AI outputs safely without script execution risks.
- **NoSQL Injection & Mass Assignment Defense:** Database queries enforce strict string type assertions and operator stripping (`$`, `.`) with dedicated schema normalization before persisting records.
- **Content Security Policy (CSP):** Both `server.js` and `vercel.json` enforce modern CSP headers restricting script, style, and external connection boundaries.
- **Automated Regression Suite:** 22 automated defensive tests verify security controls continuously with a 100% pass rate. See the full audit report in [`SECURITY_AUDIT_REPORT.md`](SECURITY_AUDIT_REPORT.md).

---

## 🌐 Deployment

### Deploy to Vercel (Recommended)
1. Push your repository to GitHub.
2. Import the project into your [Vercel Dashboard](https://vercel.com).
3. Set your environment variables in Vercel settings:
   - `GOOGLE_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `JWT_SECRET`
   - `BYOK_ENCRYPTION_KEY` *(32+ char secret for AES-256-GCM BYOK key encryption)*
   - `ALLOWED_ORIGINS` (`https://nova-ai-rohann.vercel.app`)
4. Run [`supabase_migration.sql`](supabase_migration.sql) inside your Supabase SQL Editor to provision the expansion tables and Row-Level Security policies.
5. Click **Deploy**. Vercel will automatically build the serverless functions declared in [`vercel.json`](vercel.json).

---

## 🛡️ License & Acknowledgements

- **Author:** Rohan Mondal
- **License:** Released under the [MIT License](LICENSE).
- **Typography:** [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans), [Inter](https://fonts.google.com/specimen/Inter), and [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk).
- **Icons:** Feather & Lucide SVG icons.

---

<div align="center">
  <sub>Built with ❤️ and architectural rigor by Rohan Mondal</sub>
</div>
