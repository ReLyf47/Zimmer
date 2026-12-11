# Zimmer

A lightweight, browser-based workplace and video conferencing environment with a suspiciously familiar layout.

Runs entirely from a single Vite dev command—complete with real peer-to-peer WebRTC calls, an automatic public join link for remote attendees, hardware camera/microphone/speaker selection, and an optional studio for populating rooms with stand-in colleagues when you need a fuller grid.

---

## Highlights

- **Real Calls, Zero-Config Join Links (`npm run dev`)**: Starting the dev server brings up an embedded WebSocket signaling relay (`/ws/live`) alongside an automatic Cloudflare Quick Tunnel (`*.trycloudflare.com`), printing a ready-to-share HTTPS `/j/<meeting-id>` link straight into your terminal. Anyone with the link can open it on desktop or mobile and join the meeting live with audio, video, screen sharing, chat, and reactions.
- **Hardware Camera, Microphone & Speaker Chooser**: Live `MediaDevices` enumeration with USB hot-plug detection (`devicechange`), instant mid-call camera and mic switching (`replaceTrack`), audio output routing (`setSinkId`), speaker chime test, 3-second mic record-and-playback check, and one-click fallback to the Virtual Studio Camera.
- **Cast & Roster Studio (`Ctrl+Shift+P`)**: Populate a room with up to 200+ custom on-cam or off-cam attendees—looping MP4/WebM clips, still portraits with subtle webcam breathing motion, procedural studio backdrops, active-speaker simulation, multi-persona chat, and live polls. Ideal for 49-tile layout testing, product demos, screenshots, or maintaining a convincing schedule on a quiet Tuesday.
- **Clean Capture Mode (`Ctrl+Shift+H`)**: Quietly tucks away authoring buttons and live-link chrome whenever you want an uncluttered window.
- **Full Workplace Suite**: Home, Team Chat, Mail, Calendar, Meetings, Phone, Contacts, Docs, Whiteboards, Clips, Notes, Tasks, and Apps, paired with `Classic`, `Bloom`, `Agave`, and `Rose` themes across `Light`, `Dark`, and `System` color modes.
- **Flexible Stage Views**: Gallery View (25 or 49 tiles per paginated screen), Speaker View, Multi-speaker View, Immersive Scenes (`Auditorium`, `Boardroom`, `Fireside`), Virtual Backgrounds, Annotations, Breakout Rooms, and Live Captions.

---

## Quick Start

```bash
npm install
npm run dev
```

On startup, `npm run dev` launches Vite, attaches the signaling server, opens a public HTTPS tunnel, and prints a joinable link right in the terminal:

```text
╭──────────────────────────────────────────────────────────────────╮
│  Zimmer Live Meeting Ready                                       │
│  Host App:       http://localhost:5173                           │
│  Joinable Link:  https://<random-slug>.trycloudflare.com/j/84291043318  │
│  LAN Link:       http://<your-lan-ip>:5173/j/84291043318         │
╰──────────────────────────────────────────────────────────────────╯
```

> **Note:** On the very first run, `cloudflared` automatically downloads its platform binary once into `node_modules` if `cloudflared` is not already installed on your `PATH`.

### Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite + live signaling server + automatic public `trycloudflare.com` join link |
| `npm run dev:local` | Start Vite + live signaling server on localhost / LAN only (`ZIMMER_TUNNEL=0`) |
| `npm run build` | Run TypeScript typechecking (`tsc -b`) and build production assets to `dist/` |
| `npm run preview` | Preview the production build with the same `/ws/live` signaling & tunnel plugin |

---

## How Live Joinable Links Work

1. **Start hosting** from **Home → New meeting** (quick start or **New Meeting Setup**), **Meetings → Start**, or **Join** an existing room.
2. **Share the link** printed in your terminal, shown in the **New Meeting Setup** dialog, or copied from the top-left **Copy Join Link** pill inside a live call.
3. **Guests open `/j/<meeting-id>`** in any modern browser. A pre-join lobby lets them preview their camera, pick their microphone and speaker, enter a display name, and step right into the meeting.
4. **Host controls work across real peers**:
   - **Host tools (Security)**: toggle **Lock Meeting** or **Enable Waiting Room** (guests pause in a waiting room until you click **Admit**).
   - **Mute / Mute All / Remove / Put in Waiting Room**: enforced cleanly over the signaling channel.
   - **Shared Cast Sync**: if you keep custom studio participants in the room, lightweight state syncs automatically so remote guests see the same crowded stage—even if they don't ask questions about why everyone else is so quiet.

### Why HTTPS? & Optional TURN Config

Modern browsers block `getUserMedia` (camera & microphone) on non-localhost HTTP origins. Using an automatic `https://*.trycloudflare.com` tunnel gives remote guests a proper secure context with zero router port-forwarding.

Connections use peer-to-peer WebRTC (MDN Perfect Negotiation) with public Google & Cloudflare STUN servers by default. For strict corporate NATs or symmetric firewalls, pass custom ICE/TURN servers via `.env`:

```bash
VITE_ICE_SERVERS='[{"urls":"turn:turn.example.com:3478","username":"user","credential":"secret"}]'
```

---

## Camera, Microphone & Speaker Chooser

Device selection is wired everywhere you'd expect:

- **In-Meeting Toolbar Carets (`^`)**: Click the small upward arrow beside **Audio / Unmute** or **Video / Stop Video** (or focus it and press `ArrowDown` / `ArrowUp`) to switch microphones, speakers, and cameras on the fly—including **Virtual Studio Camera**—or trigger **Test Speaker**.
- **Settings → Video & effects / Audio**: Full device dropdowns, manual **Refresh** / permission prompt buttons, live input level meter, **Test Speaker** chime, **Test Mic (Record 3s)** echo loopback, noise suppression level, and virtual backgrounds.
- **Pre-Join Lobby (`/j/<meeting-id>`) & Join / Setup Modals**: Pick devices and check audio levels before stepping onto the stage.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + Shift + P` | Open / close Custom People Studio |
| `Ctrl + Shift + H` | Toggle Clean Capture Mode (hide studio & share-link chrome) |
| `Alt + A` | Mute / unmute microphone |
| `Alt + V` | Start / stop camera |
| `Alt + Y` | Raise / lower hand |
| `Alt + U` | Toggle Participants side panel |
| `Alt + H` | Toggle Meeting Chat side panel |
| `Alt + S` | Open Share Screen picker |
| `Alt + R` | Start / stop local recording indicator |
| `Alt + F` | Enter / exit fullscreen |

---

## Project Structure

```text
├── server/
│   └── livePlugin.ts          # Vite dev/preview plugin: /ws/live signaling, /api/live/*, cloudflared tunnel
├── src/
│   ├── store/ZoomContext.tsx  # App state, MediaDevices management, WebRTC peer orchestration
│   ├── types/zoom.ts          # TypeScript models for rooms, peers, devices, and workspace tabs
│   ├── utils/
│   │   ├── liveSession.ts     # WebRTC Perfect Negotiation client + live track swapping
│   │   ├── mediaDevices.ts    # Device enumeration, constraints fallback, setSinkId & speaker chime
│   │   ├── mediaStorage.ts    # IndexedDB persistence for uploaded custom camera clips & photos
│   │   ├── proceduralCam.ts   # Canvas-rendered procedural virtual camera scenes
│   │   └── sounds.ts          # Web Audio UI sound cues & Phone DTMF synthesizer
│   └── components/
│       ├── chrome/            # WindowTabBar
│       ├── common/            # ToolbarPopoverMenu, ContextMenu, ZoomDialog, ZoomAvatar
│       ├── hub/               # Home, Team Chat, Mail, Calendar, Meetings, Phone, Contacts, Docs, Whiteboards, Clips
│       ├── meeting/           # MeetingView, VideoStage, VideoTile, RemoteAudioPlayer, bars, panels & modals
│       └── studio/            # CustomPeopleStudio (single, bulk, presets, drag-and-drop, JSON import/export)
└── vite.config.ts
```

## Tech Stack

- **Frontend**: React 18, TypeScript 5.7, Vite 6, Lucide Icons, IndexedDB
- **Real-Time Transport**: Native browser WebRTC (`RTCPeerConnection` + `MediaDevices` + `setSinkId`)
- **Signaling & Public Ingress**: Node `ws` WebSocket server + `cloudflared` Quick Tunnel inside Vite
