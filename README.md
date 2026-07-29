# LMC Theater

Family movie night voting for the Local Multi-Cinema Theater. Runs on a Jetson Nano with a touchscreen kiosk and phone voters over home Wi‑Fi.

See [docs/overview.md](docs/overview.md) for architecture and build phases.

## Quick start (local dev)

```bash
cp .env.example .env
npm install
npm run db:generate
npm run dev
```

Open [http://localhost:3000/display](http://localhost:3000/display) for the kiosk view, [http://localhost:3000/admin](http://localhost:3000/admin) to manage sessions (default PIN `1234` from `.env.example`), or hit [http://localhost:3000/api/health](http://localhost:3000/api/health) to verify SQLite is connected.

**Movie providers in admin** (pick any that apply):

- **Manual** — always works; enter title, poster URL, trailer key (no API key).
- **Prime Video** — [Video Central APIs](https://videocentral.amazon.com/support/developer-apis) via `AMAZON_PV_*` env vars, or copy `data/amazon-catalog.example.json` → `data/amazon-catalog.json` for local search.
- **TMDB** — optional; set `TMDB_API_KEY` when you have one.

## Docker (recommended)

```bash
cp .env.example .env
# Local dev: use localhost in BASE_URL (docker-compose sets this by default)
cp data/amazon-catalog.example.json data/amazon-catalog.json  # optional Prime catalog

docker compose up --build -d
docker compose logs -f app   # watch startup
```

- App: [http://localhost:8080](http://localhost:8080)
- Admin: [http://localhost:8080/admin](http://localhost:8080/admin) (PIN from `.env`)
- Health: [http://localhost:8080/api/health](http://localhost:8080/api/health)
- SQLite + catalog live in `./data` (mounted into the container)

Stop: `docker compose down`

### Jetson Nano (ARM64)

```bash
docker compose -f docker-compose.yml -f docker-compose.jetson.yml up -d --build
```

Set `BASE_URL=http://lmc-theater.local:8080` in `.env` on the Jetson.

## Project layout

```
LMC-Theater/
├── src/               # Next.js app (UI + API routes)
├── docker/            # ARM64 Dockerfile
├── data/              # SQLite + poster cache (gitignored)
├── deploy/            # systemd + kiosk autostart
└── docs/overview.md   # architecture reference
```
