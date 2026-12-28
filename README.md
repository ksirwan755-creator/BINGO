# BINGO — Project foundation

A mobile-first Bingo prototype for Kurdish (Badini), Arabic, and English.

## Current repository status

This repository currently contains a static browser prototype:
- `index.html` — application layout
- `styles.css` — mobile-first dark interface
- `app.js` — language switching, locally saved demo rooms, admin demo form, and a local number caller

The current version is **not a production multiplayer service**. Rooms are stored in the current browser's `localStorage`; another phone will not see them. Number calls are local to one browser. There is no verified user identity, server-side admin permission, database, real-time synchronization, payment processing, or withdrawal system.

## Product rules

1. Only the administrator may create, edit, start, pause, or close rooms.
2. Regular players may only browse administrator-created rooms and join them.
3. No room-creation control is available to regular players.
4. The first release is Bingo only. Slot and other games are out of scope until a later release.
5. No coin shop or in-app coin store.
6. The administrator controls the Bingo format, card price setting (1,000 / 5,000 / 10,000 IQD), room capacity, start time, and prize configuration.
7. A player may use only one card in a game.
8. The player's card must remain private to that player; the room shows the called numbers to everyone.
9. The number caller must draw each number once, display it, and support voice announcements.
10. Kurdish (Badini), Arabic, and English are required.

## Planned release stages

### Stage 1 — Browser prototype
- Mobile-first home and room list
- Admin-only room creation interface (demo access only)
- Room view, generated card, and local number-calling demonstration
- Language switching

### Stage 2 — Secure accounts and backend
- Phone-number verification
- Server-side admin authorization (never trust a client-side passcode)
- Database-backed rooms, players, cards, and game state
- Real-time room updates across devices
- Enforce one card per verified player per game
- Reconnect handling and audit logs

### Stage 3 — Complete Bingo gameplay
- Configurable countdown and purchase lock
- Automatic game start and controlled restart
- Number voice announcements
- Chat and emoji support
- Up to 30 voice participants, subject to a suitable real-time voice service
- Admin pause, warning, and anti-cheating controls
- Admin-only special rooms and prize assignment

### Stage 4 — Operations and compliance
- Admin reports and support tools
- Security and abuse testing
- Review applicable Iraqi/Kurdistan laws and payment-provider rules before enabling paid entry, prizes, deposits, or withdrawals

## Important security and money notice

The current admin demo code is not authentication and can be discovered in the browser source. Local browser storage can also be edited by a player. Do not use this prototype for real-money games, deposits, prizes, or withdrawals. Production admin permissions and all money-related rules must be enforced by a trusted server after legal and payment compliance review.

## Running the prototype

Open `index.html` in a static web host. No build step is currently required.
