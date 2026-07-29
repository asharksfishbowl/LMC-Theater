# LMC Theater

## Purpose

An application to help families vote on and schedule a movie viewing for the Local Multi-Cinema Theater. Runs on a **Jetson Nano with a touchscreen** as a local appliance: the Nano hosts the server, drives the kiosk display, and serves phone voters over home Wi‑Fi.

## Features

- **Configurable movie metadata providers** — pluggable APIs (TMDB first; Netflix/Prime/Hulu-style availability in a later phase)
- **Rich movie presentation** — trailers, screenshots/backdrops, descriptions
- **QR-based voting** — each viewer votes once per movie per session
- **Configurable viewer count** — organizer sets how many voters participate (e.g. 5 family members); kiosk shows progress (e.g. 3/5 voted)
- **Scheduled viewing times** — pick showtime slots after voting closes

## Deployment target

| Component | Role |
|-----------|------|
| **Jetson Nano** | Runs Docker stack; always-on LAN server |
| **Touchscreen** | Chromium kiosk — `/display` (public) and `/admin` (organizer) |
| **Phones** | Scan QR → `/vote/{sessionId}` on `http://lmc-theater.local:8080` |

```mermaid
flowchart TB
    subgraph Jetson["Jetson Nano"]
        Kiosk[Chromium kiosk]
        App[App container]
        DB[(SQLite in /data)]
        Kiosk --> App
        App --> DB
    end
    Phones[Phones on LAN] --> App
    App --> TMDB[TMDB API]
```

## Architecture

### Stack

| Layer | Choice |
|-------|--------|
| App | Next.js standalone |
| Database | SQLite (`/data/lmc.db`) |
| Containers | Docker Compose, `linux/arm64` |
| Kiosk | Host Chromium `--kiosk http://127.0.0.1:8080/display` |
| Discovery | mDNS hostname `lmc-theater.local` for QR URLs |

### Routes

| Route | Audience | Purpose |
|-------|----------|---------|
| `/display` | Touchscreen kiosk | Idle, lobby, live voting, results, scheduled showtime |
| `/admin` | Organizer (PIN) | Create session, set viewer count, search TMDB, control flow |
| `/vote/{sessionId}` | Phones | Browse ballot, cast votes |
| `/api/*` | App | JSON API |

### Display modes (kiosk state machine)

`Idle` → `Lobby` → `VotingOpen` → `Results` → `Scheduled` → `Idle`

- **Idle** — attract screen, clock, optional poster carousel
- **Lobby** — ballot preview, QR code, "voting opens soon"
- **VotingOpen** — live vote bars, QR, countdown, viewer progress (e.g. **3/5 voted**)
- **Trailer** — full-screen YouTube embed (tap poster to preview)
- **Results** — winning movie and final tallies
- **Scheduled** — winner + showtime countdown

Touch UX: 48px+ tap targets, high contrast, readable from couch distance, no hover-only controls.

### Configurable viewer count

Set per session (or default in config) via **`viewerCount`** (e.g. 1–20).

| Setting | Behavior |
|---------|----------|
| **`viewerCount`** | Expected number of voters for the session |
| **Voter identity** | Anonymous `voterId` cookie on each phone (shared session QR) |
| **Enforcement** | At most **`viewerCount`** distinct voters per session; one vote per movie per voter |
| **Kiosk feedback** | `GET /api/sessions/{id}/public` includes `votersParticipated / viewerCount` |

Phones join via **one shared session QR** → `/vote/{sessionId}`. The system tracks unique `voterId`s until `viewerCount` is reached; additional devices can view the ballot but not vote (admin can reset if needed).

Phase 2 (deferred): per-viewer token QR — admin generates **`viewerCount`** single-use links (`/vote/{sessionId}?token=...`).

Env/config: `DEFAULT_VIEWER_COUNT=5`, overridable per session in admin.

### Movie metadata (multi-provider)

Providers implement a common interface (`manual`, `amazon`, `tmdb`):

- `search(query)` — admin movie search
- `getDetails(externalId)` — title, overview, poster URL, trailer key

| Provider | When to use |
|----------|-------------|
| **manual** | No API keys; organizer enters title, overview, poster URL, YouTube trailer key |
| **amazon** | [Prime Video Content APIs](https://videocentral.amazon.com/support/developer-apis) (`AMAZON_PV_*` in `.env`) or `data/amazon-catalog.json` for local catalog search |
| **tmdb** | Optional; `TMDB_API_KEY` when available |

All provider calls are **server-side only**. On add movie, details are normalized into SQLite (`provider` + `external_id` on `session_movies`).

Phase 5+: additional availability filtering (Netflix/Hulu-style) as separate providers.

### Voting model

**Approval voting:** each viewer may vote for every movie they are willing to watch. Winner = highest vote count; ties broken by earliest-added movie.

Rules:

- Session status must be `open`
- `UNIQUE(session_id, voter_id, session_movie_id)` — one vote per movie per voter
- Distinct voters capped at **`viewerCount`**

### Scheduling

Organizer adds showtime slots; after voting closes, picks winning movie + slot. Kiosk `/display` shows final choice and countdown.

### Data model (SQLite)

```
sessions          — id, title, status, viewer_count, voting_opens_at, voting_closes_at
session_movies    — session_id, provider, external_id, title, poster_path, overview, trailer_youtube_key
votes             — session_id, voter_id, session_movie_id (unique per session+voter+movie)
voter_tokens      — optional strict mode: session_id, token, voter_id, used_at
showtime_slots    — session_id, starts_at, label
scheduled_result  — session_id, winning_movie_id, showtime_slot_id
```

### API (MVP)

| Method | Path | Notes |
|--------|------|-------|
| GET | `/api/health` | Docker healthcheck |
| POST | `/api/admin/login` | PIN auth |
| POST | `/api/sessions` | Create; body includes `viewerCount` |
| PATCH | `/api/sessions/{id}` | Update `viewerCount` while draft |
| GET | `/api/sessions/{id}/public` | Movies, vote counts, status, viewer progress, QR URL |
| POST | `/api/sessions/{id}/movies` | Add by `provider` + `externalId` (or manual fields) |
| POST | `/api/sessions/{id}/open` | Open voting |
| POST | `/api/sessions/{id}/close` | Close voting |
| POST | `/api/sessions/{id}/votes` | Cast vote |
| POST | `/api/sessions/{id}/schedule` | Set winner + showtime |
| GET | `/api/movies/providers` | List configured providers |
| GET | `/api/movies/search?q=&provider=` | Provider search proxy |

### Docker / Jetson

```
LMC-Theater/
├── src/                   # full-stack Next.js app (UI + /api)
├── docker/Dockerfile      # multi-stage, linux/arm64
├── docker-compose.yml     # app on 8080:3000, volume ./data:/data
├── data/                  # SQLite + poster cache (gitignored)
├── .env.example
└── deploy/                # systemd unit, kiosk autostart, jetson-setup.md
```

**Environment:**

| Variable | Purpose |
|----------|---------|
| `TMDB_API_KEY` | TMDB v3 key (optional) |
| `AMAZON_PV_API_BASE` | Prime Video Content API base URL |
| `AMAZON_PV_API_TOKEN` | Bearer token (if used by your onboarding) |
| `AMAZON_PV_GET_AVAILS_PATH` | Defaults to `/GetAvailsFullExtract/{id}` |
| `AMAZON_PV_SEARCH_PATH` | Partner search path (if provided) |
| `BASE_URL` | `http://lmc-theater.local:8080` — used in QR codes |
| `DATABASE_URL` | `file:/data/lmc.db` |
| `ADMIN_PIN` | Hashed PIN for `/admin` |
| `DEFAULT_VIEWER_COUNT` | Default voters when creating a session |

**Deploy flow:** build `linux/arm64` image on Mac → load on Jetson → `docker compose up -d` → systemd auto-start → Chromium kiosk on boot.

**Backup:** copy `./data/` (SQLite + posters).

### Build phases

1. Docker + SQLite + health endpoint on Jetson
2. Multi-provider search + add movies (admin) — manual, Amazon, optional TMDB
3. Voting API + phone page + configurable `viewerCount` ✓
4. Kiosk `/display` modes + live poll + viewer progress
5. Scheduling + trailer playback + poster cache
6. Strict per-viewer tokens (optional) + streaming availability providers

## Decisions

- [x] **App runtime** — Next.js standalone
- [x] **Voter access** — shared session QR + anonymous `voterId` cookie
- [x] **Voting model** — approval voting (vote for all movies you’d watch)
