# CricDrive — Full Project Implementation Prompt

> Use this document as a direct build prompt for a developer or an AI coding assistant (e.g. Claude Code). It contains scope, architecture, data models, screen flows, and detailed cricket-scoring logic needed to implement CricDrive end-to-end.

---

## 1. Project Summary

**App Name:** CricDrive
**Tagline:** "Drive every match, ball by ball."
**Type:** Cross-platform web app (mobile-responsive), cricket match scoring, umpiring, and tournament hosting platform — similar in spirit to CricHeroes/CricClubs.

**Core Pillars:**
1. Mobile-number based auth (OTP login/register), auto-generated unique Player ID
2. Cinematic 3D landing/intro experience before entering the app
3. Home dashboard: live/upcoming matches, host a tournament, profile
4. Profile picture via camera capture or file upload
5. Full ball-by-ball live scoring engine following official cricket rules
6. Umpire controls (wide/no-ball/bye/leg-bye/out/free-hit/review) built into the scoring flow

---

## 2. Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React (Vite), TailwindCSS, Framer Motion (UI motion) |
| 3D Intro | Three.js / React Three Fiber (`@react-three/fiber`, `@react-three/drei`) |
| State Mgmt | Redux Toolkit or Zustand |
| Backend | Node.js + Express.js |
| Database | MongoDB (Mongoose ODM) |
| Realtime | Socket.IO (live score broadcast to viewers) |
| Auth | JWT (access + refresh tokens), OTP via SMS gateway (MSG91 / Twilio Verify / Firebase Phone Auth) |
| File/Image storage | Cloudinary or AWS S3 (profile pictures, team logos) |
| Camera capture | `react-webcam` or native `<input capture="user">` fallback for mobile |
| Hosting | Frontend: Vercel/Netlify · Backend: Render/Railway/AWS EC2 · DB: MongoDB Atlas |

---

## 3. High-Level User Flow

```
Launch App
   → 3D Animated Splash/Intro (CricDrive logo spin, stadium/ball 3D scene)
   → Auth Gate
        → New user: Register (Mobile Number → OTP → Set Name/Password) → Player ID generated
        → Existing user: Login (Mobile Number → OTP or Password)
   → Onboarding: Upload/Capture Profile Picture (skippable, editable later)
   → Home Dashboard
        → Matches (Live / Upcoming / Completed / My Matches)
        → Host a Tournament
        → Start a Match (Quick Match)
        → Profile / Player Stats
   → Match Setup Wizard → Toss → Live Scoring Screen (Scorer + Umpire controls) → Scorecard/Summary → Save to profile stats
```

---

## 4. Authentication & Player ID System

### 4.1 Registration Flow
1. User enters **mobile number** (with country code selector, default +91).
2. Backend generates 6-digit OTP, stores hashed OTP + expiry (5 min) in `otp_requests` collection, sends via SMS gateway.
3. User enters OTP → verified against hash & expiry → if valid, proceed to profile completion (Full Name, Email [optional], Date of Birth, Preferred Role: Batter/Bowler/All-rounder/Wicketkeeper, Batting/Bowling style).
4. On successful registration, backend generates a **unique Player ID** — format: `CD` + 6-digit sequential/random number (e.g. `CD100234`), guaranteed unique via DB constraint.
5. JWT access token (short-lived, 15 min) + refresh token (7–30 days, httpOnly cookie) issued.

### 4.2 Login Flow
1. User enters registered mobile number.
2. Choice: **Login via OTP** (same OTP flow as above) or **Login via Password** (if set during registration).
3. On success, JWT issued, user routed to Home.

### 4.3 Security Rules
- Rate-limit OTP requests (max 5/hour per number, 60s cooldown between sends).
- OTP hashed (bcrypt) before storage; never store/log plaintext OTP.
- Lock account temporarily after 5 failed OTP attempts.
- Mobile number is the unique identifier; enforce uniqueness in DB.
- Player ID is immutable once generated.

### 4.4 API Endpoints
```
POST /api/auth/send-otp        { mobile }
POST /api/auth/verify-otp      { mobile, otp, purpose: 'login'|'register' }
POST /api/auth/register        { mobile, name, dob, role, battingStyle, bowlingStyle, password? }
POST /api/auth/login-password  { mobile, password }
POST /api/auth/refresh-token
POST /api/auth/logout
GET  /api/auth/me
```

---

## 5. 3D Landing / Intro Experience

- Built with **React Three Fiber**. Scene ideas: a rotating cricket ball with stitching detail, stadium floodlights fading in, "CricDrive" logo materializing with a bat-swing motion trail, or a cricket bat that "drives" the logo into place.
- Duration: 2.5–4 seconds, skippable with a tap ("Skip" fades in after 1s).
- Fallback: on low-end devices or WebGL unsupported, gracefully degrade to a 2D animated (CSS/Lottie) splash with the same branding.
- After intro completes, transition (crossfade/slide) into the Auth Gate (or Home if already logged in via persisted refresh token).
- Use this intro again subtly (lighter version) as a loading transition between Match Setup → Live Scoring for cinematic consistency.

---

## 6. Branding / Logo

- **Name:** CricDrive
- **Logo concept:** A stylized cricket bat forming the "D" in "Drive", or a bat-and-ball motion-blur streak forming a check/drive-shot arc, in a bold sporty wordmark.
- **Suggested palette:** Deep pitch green (#0B3D2E), stadium gold (#F4B400), chalk white (#FFFFFF), with an accent red/maroon (cricket ball) (#C8102E).
- **Typography:** Bold condensed sans-serif for the wordmark (e.g. "Rajdhani", "Oswald", "Barlow Condensed"), clean sans (e.g. "Inter") for UI text.
- Deliver logo as SVG (scalable, works for favicon, app icon, splash).

---

## 7. Home Dashboard

### Sections
1. **Top bar:** CricDrive logo, notification bell, profile avatar (tap → profile).
2. **Matches tab:**
   - Live Matches (auto-updating score cards, tap to view live scorecard)
   - Upcoming Matches (scheduled by user or joined tournaments)
   - My Matches / Match History
   - Search & filter by tournament, team, date
3. **Host a Tournament:**
   - Create tournament: name, format (Knockout / Round Robin / League+Playoffs), number of teams, match type (T20/ODI/T10/Custom overs), venue(s), start/end date, tournament logo.
   - Add teams & players (invite via Player ID or mobile number, or add as guest players).
   - Auto-generate fixtures (round robin scheduler / knockout bracket).
   - Tournament dashboard: points table, standings, top run-scorers, top wicket-takers.
4. **Start a Match (Quick Match):** jumps into Match Setup Wizard (Section 8) without needing a tournament.
5. **Profile shortcut:** avatar, name, Player ID, career stats summary (matches, runs, wickets, average, strike rate).

---

## 8. Profile Picture — Camera or Upload

- On onboarding and in Profile Settings, show a modal with two options:
  - **"Take Photo"** → opens device camera (use `react-webcam` on desktop, native `<input type="file" accept="image/*" capture="user">` on mobile for best camera access) → live preview → capture → crop/circle-crop UI (use `react-easy-crop`) → confirm.
  - **"Upload from Files"** → native file picker → crop UI → confirm.
- Validate: image only, max 5MB, auto-compress client-side (e.g. `browser-image-compression`) before upload.
- Upload to Cloudinary/S3, store returned URL in user profile.
- Default placeholder avatar (jersey silhouette in brand colors) if skipped.

---

## 9. Match Setup Wizard

Before scoring begins, collect:
1. **Match type:** T10 / T20 / ODI / Test-style / Custom (overs per innings, e.g. 5–50).
2. **Teams:** Team A & Team B names, logos (upload), squad list (add players by Player ID search or as guest/manual entries with just a name).
3. **Playing XI selection** for each team (min 2 up to 11, support underarm/gully variants with fewer players if desired via a "custom squad size" toggle).
4. **Venue** (name, city — optional GPS).
5. **Toss:** select toss-winning team → choice: Bat or Bowl first.
6. **Match officials:** assign Scorer (defaults to match creator), Umpire(s) — can be same as scorer for casual matches, or invite another registered user as 3rd-party umpire.
7. **Rules toggles:**
   - Powerplay overs (auto default by format, editable)
   - No-ball re-bowl + free-hit on/off
   - Wide/no-ball run value (default 1, editable)
   - DLS method for rain-interrupted matches (optional integration/manual entry)
   - Max overs per bowler (auto-calculated: total overs / 5, standard rule)

---

## 10. Live Scoring Engine — Core Cricket Rules to Implement

This is the heart of the app. Model the **innings as a nested structure**: `Match → Innings → Overs → Balls`.

### 10.1 Data captured per ball (the atomic unit)
```json
{
  "inningsNumber": 1,
  "overNumber": 4,
  "ballNumberInOver": 3,
  "bowler": "playerId",
  "striker": "playerId",
  "nonStriker": "playerId",
  "runsScored": 0,
  "extraType": null,      // "wide" | "noball" | "bye" | "legbye" | null
  "extraRuns": 0,
  "isWicket": false,
  "wicketType": null,     // see 10.4
  "dismissedPlayer": null,
  "fielders": [],          // catcher/thrower/stumper involved
  "isFreeHit": false,
  "commentary": "string",
  "timestamp": "ISODate"
}
```

### 10.2 Run Scoring Controls (Scorer UI buttons)
- Quick-tap buttons: **0, 1, 2, 3, 4, 5, 6**
- **Extras:** Wide, No Ball, Bye, Leg Bye — each opens a sub-panel to add runs taken on that extra (e.g. Wide + 2 run-out attempt = 1 (wide) + 2 (overthrow/run) recorded distinctly).
- **Wicket** button → opens Wicket Modal (see 10.4).
- **Undo last ball** (critical — mis-taps happen; maintain an action stack).
- **Retire batter** (retired hurt / retired out) with immediate new-batter prompt.
- **Change bowler** prompted automatically at end of over.
- **Declare innings** (for formats that allow it).

### 10.3 Ball Validity & Over Rules
- A **wide** or **no-ball** does NOT count as a legal delivery — over does not progress; batting team gets +1 run automatically (configurable) plus any runs scored off it.
- A **no-ball** additionally triggers the next ball being a **Free Hit** (batter cannot be dismissed except run-out, stumped-off-a-no-ball is not out, hit-wicket not out on free hit — implement exact free-hit dismissal exceptions).
- **Bye/Leg-bye**: legal delivery (counts toward the over), runs credited to Extras not the batter.
- Over completes after **6 legal deliveries**; auto-prompt "Select next bowler" (must differ from the over just bowled — no bowler can bowl two consecutive overs).
- **Strike rotation:** auto-swap striker/non-striker on odd runs (1, 3, 5) and at the end of every completed over.
- **Max overs per bowler** enforced (block selecting a bowler who has bowled their quota) except in unlimited-overs formats.

### 10.4 Wicket Types to Support
Implement the full official list with correct rules:
1. **Bowled**
2. **Caught** (record catcher; if caught off a no-ball, batter not out, runs off the bat don't count but no-ball run does)
3. **LBW** (leg before wicket — not valid off a no-ball)
4. **Run Out** (record end at which run out occurred, fielder(s)/thrower involved; valid even off a wide or no-ball or free hit)
5. **Stumped** (by wicketkeeper; not valid off a no-ball)
6. **Hit Wicket**
7. **Retired Out**
8. **Timed Out**
9. **Handled the Ball / Obstructing the Field** (rare, include for completeness)
10. **Hit the Ball Twice**

On any wicket: prompt for **next batter** immediately (skip if all out or innings/overs complete).

### 10.5 Innings Completion Triggers
- All legal overs bowled, **or**
- 10 wickets down (or `squadSize - 1` for custom smaller squads), **or**
- Target chased successfully (2nd innings only — match ends the instant winning run is scored), **or**
- Innings declared (if enabled), **or**
- Match abandoned/DLS revised target reached.

### 10.6 Second Innings & Result Calculation
- Show **target = Innings1Runs + 1**, required run rate, balls remaining live during 2nd innings.
- Auto-detect win condition ball-by-ball: if chasing team crosses target → match ends instantly, show "Team X won by N wickets (with M balls remaining)".
- If overs completed and scores level → **Tie** (or trigger Super Over if configured).
- If defending team's total not chased and all out/overs done → "Team Y won by N runs".
- **Super Over** support: mini 1-over-per-side shootout with its own mini scoring flow, reusing the same ball-by-ball engine scoped to 1 over.

### 10.7 Live Stats Auto-Computed
- **Batting:** runs, balls faced, 4s, 6s, strike rate = (runs/balls)×100, dismissal description.
- **Bowling:** overs bowled, maidens, runs conceded, wickets, economy = runs/overs.
- **Partnership tracker:** current partnership runs & balls between the two batters at crease.
- **Run rate / required run rate**, **Manhattan/worm graph data** (runs per over), **fall of wickets** timeline.
- **Extras breakdown** (wides, no-balls, byes, leg-byes, penalty runs).

### 10.8 Umpiring Controls (built into scorer/umpire view)
- **Out / Not Out decision panel** when a wicket appeal is raised — umpire confirms dismissal type before it's recorded.
- **Wide / No-ball signal buttons** (umpire signals first, scorer's ball entry auto-syncs).
- **Free Hit indicator** shown clearly on-screen for the following delivery.
- **Review / DRS-lite (optional):** allow marking a decision as "Under Review" → Confirmed/Overturned, with limited reviews per team per innings (configurable, e.g. 2 unsuccessful reviews per innings).
- **Penalty runs** entry (for illegal fielding, ball tampering, timed-out breaches, etc.) — 5-run penalty presets.
- Role-based permission: if Scorer and Umpire are different logged-in users, wicket/out decisions require Umpire confirmation before finalizing on the scorecard (basic approval workflow via Socket.IO event).

### 10.9 Live Broadcast (Socket.IO)
- Every ball event emits `ball:update` to a room keyed by `matchId`; spectators viewing the match see the scorecard update in real time without refresh.
- Emit granular events: `over:complete`, `wicket:fallen`, `innings:complete`, `match:result` for UI animations/notifications.

---

## 11. Database Schema (MongoDB / Mongoose)

```
User {
  _id, playerId (unique, e.g. CD100234), mobile (unique), name, email,
  dob, role, battingStyle, bowlingStyle, profilePicUrl,
  passwordHash?, createdAt, careerStats: { matches, runs, wickets, avg, sr, economy, centuries, fifties, fiveWicketHauls }
}

OtpRequest { mobile, otpHash, purpose, expiresAt, attempts }

Team { _id, name, logoUrl, createdBy, players: [ { userId?, guestName?, role } ] }

Tournament {
  _id, name, logoUrl, format, matchType, overs, teams: [teamId],
  fixtures: [ { matchId, round, teamA, teamB, scheduledAt } ],
  pointsTable: [ { teamId, played, won, lost, tied, nrr, points } ],
  createdBy
}

Match {
  _id, tournamentId?, matchType, totalOvers, venue,
  teamA, teamB, playingXI: { teamA: [userIds], teamB: [userIds] },
  toss: { winner, decision },
  officials: { scorerId, umpireIds: [] },
  status: 'upcoming'|'live'|'completed'|'abandoned',
  innings: [ InningsSchema ],
  result: { winner, margin, method },
  createdBy, createdAt
}

InningsSchema {
  battingTeam, bowlingTeam, totalRuns, totalWickets, oversBowled,
  overs: [ { overNumber, bowlerId, balls: [ BallSchema ], runsInOver, maiden } ],
  fallOfWickets: [ { wicketNum, runs, over, batterOut } ],
  extras: { wides, noballs, byes, legbyes, penalty },
  battingCard: [ { playerId, runs, balls, fours, sixes, sr, howOut, bowlerId?, fielderId? } ],
  bowlingCard: [ { playerId, overs, maidens, runs, wickets, economy } ]
}

BallSchema { as defined in 10.1 }
```

---

## 12. Key REST API Endpoints (beyond auth)

```
GET    /api/users/:playerId
PATCH  /api/users/me/profile-picture

POST   /api/teams
GET    /api/teams/:id

POST   /api/tournaments
GET    /api/tournaments/:id
POST   /api/tournaments/:id/teams
POST   /api/tournaments/:id/generate-fixtures

POST   /api/matches                     (create match / quick match)
POST   /api/matches/:id/toss
POST   /api/matches/:id/start-innings
POST   /api/matches/:id/ball             (record a ball event — core scoring call)
POST   /api/matches/:id/undo-last-ball
POST   /api/matches/:id/wicket
POST   /api/matches/:id/change-bowler
POST   /api/matches/:id/declare
GET    /api/matches/:id/scorecard
GET    /api/matches/live
GET    /api/matches/upcoming
```

Socket.IO namespace: `/live` — client joins room `match:{id}`, server broadcasts on every scoring action.

---

## 13. Screens / Pages Checklist

1. 3D Splash/Intro
2. Login (mobile number entry)
3. OTP Verification
4. Register — Profile Details
5. Profile Picture Setup (camera/upload)
6. Home Dashboard
7. Matches List (Live/Upcoming/Completed) + Match Detail/Live Scorecard (viewer mode)
8. Host Tournament — creation wizard + Tournament Dashboard (fixtures, points table, stats leaders)
9. Start/Quick Match — Match Setup Wizard (teams, squads, toss, officials, rules)
10. Live Scoring Screen (scorer view: run buttons, extras, wicket modal, current batters/bowler panel, over timeline)
11. Umpire View (decision panel, signals, reviews)
12. Full Scorecard / Match Summary (post-match), Manhattan graph, partnership graph
13. My Profile — career stats, match history, edit profile
14. Notifications

---

## 14. Non-Functional Requirements

- **Mobile-first responsive design**, PWA-installable (add manifest.json + service worker for offline shell).
- **Accessibility:** large tap targets on scoring buttons (used courtside, often one-handed).
- **Offline resilience:** queue ball events locally and sync when connection returns (helps at grounds with poor network).
- **Scalability:** Socket.IO with Redis adapter if scaling beyond a single server instance.
- **Testing:** unit tests for the scoring engine logic (over completion, strike rotation, wicket rules, free-hit exceptions, target-chase win detection) — this is the highest-risk logic to get subtly wrong.
- **Security:** rate limiting, input validation (Joi/Zod), helmet.js, CORS restricted to known origins, JWT rotation.

---

## 15. Suggested Build Phases

1. **Phase 1 — Foundation:** Auth (OTP + Player ID), profile + picture upload, basic Home shell.
2. **Phase 2 — 3D Intro & Branding:** Three.js splash, logo, theming.
3. **Phase 3 — Match Setup + Scoring Engine (core):** teams, toss, ball-by-ball engine, wickets, overs, strike rotation — build and unit-test this in isolation first (it's the product's core value).
4. **Phase 4 — Live Broadcast:** Socket.IO real-time scorecards, viewer mode.
5. **Phase 5 — Tournaments:** creation, fixtures, points table, stats leaders.
6. **Phase 6 — Umpiring & Reviews:** decision workflow, free-hit/DRS-lite, penalty runs.
7. **Phase 7 — Polish:** PWA, offline sync, animations, notifications, graphs (Manhattan/worm/partnership).

---

### How to use this document
Paste this entire spec into your AI coding assistant (Claude Code, etc.) one phase at a time, starting with Phase 1, and ask it to scaffold the project (frontend + backend folders, package.json, base routes/models) before implementing each phase's features.
