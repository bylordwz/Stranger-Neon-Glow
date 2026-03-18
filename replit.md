# Workspace

## Overview

pnpm workspace monorepo using TypeScript. **Familiar Stranger** — a premium mobile-first anonymous chat PWA.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind CSS + Framer Motion
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## App Features

- Anonymous session creation (stranger names like "ZenithPilgrim_161")
- Real-time matchmaking queue (in-memory, polls every 2.5s)
- Private chat rooms with message polling (2s interval)
- Conversation history with last message preview
- OLED dark theme with neon cyan (#00d4ff) + electric orange (#ff6b35) accents
- Glassmorphism floating dock navigation
- Framer Motion tab transitions and radar animations
- Logo breathing neon glow animation on landing

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (auth, queue, rooms, conversations)
│   └── familiar-stranger/  # React Vite frontend (served at /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
│       └── src/schema/
│           ├── strangers.ts # Anonymous user identities
│           ├── rooms.ts     # Chat rooms (pairs of strangers)
│           └── messages.ts  # Chat messages
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## API Routes

- `POST /api/auth/session` — Create/restore anonymous session
- `POST /api/queue/join` — Join matchmaking queue (returns "waiting" or "matched")
- `POST /api/queue/leave` — Leave matchmaking queue
- `GET /api/rooms/:roomId/messages` — Get chat messages
- `POST /api/rooms/:roomId/messages` — Send a message
- `POST /api/rooms/:roomId/end` — End conversation
- `GET /api/conversations?strangerId=` — Get past conversations

## DB Tables

- `strangers` — id, name, total_conversations, total_messages, created_at
- `rooms` — id, stranger1_id, stranger2_id, names, started_at, ended_at
- `messages` — id, room_id, stranger_id, stranger_name, content, created_at
