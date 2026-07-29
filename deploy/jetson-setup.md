# Jetson Nano setup

## 1. Hostname and mDNS

```bash
sudo apt update
sudo apt install -y avahi-daemon
sudo hostnamectl set-hostname lmc-theater
```

Phones should resolve `http://lmc-theater.local:8080`.

Set `BASE_URL=http://lmc-theater.local:8080` in `.env`.

## 2. Docker

Install Docker and Docker Compose on the Jetson, then clone this repo:

```bash
git clone <repo-url> ~/LMC-Theater
cd ~/LMC-Theater
cp .env.example .env
# edit .env — add TMDB_API_KEY, confirm BASE_URL
docker compose -f docker-compose.yml -f docker-compose.jetson.yml up -d --build
```

## 3. Auto-start on boot

Copy and edit the systemd unit (replace `USER` with your username):

```bash
sudo cp deploy/lmc-theater.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable lmc-theater.service
```

## 4. Chromium kiosk

Copy the desktop autostart file:

```bash
mkdir -p ~/.config/autostart
cp deploy/lmc-kiosk.desktop ~/.config/autostart/
```

Reboot and confirm the kiosk loads `/display` and `/api/health` returns `{"status":"ok"}`.

## 5. Backup

Copy `./data/` periodically — it holds SQLite and cached posters.
