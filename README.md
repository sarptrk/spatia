# SPATIA prototype

**Live demo:** https://spatia-bice.vercel.app

Class prototype for SPATIA, a VR focus-group service for spatial design.
There is no backend. Data is mock data (`src/lib/data.ts`) plus the browser's localStorage (`src/lib/store.ts`).

> This was a class project and nothing more. It is public so anyone can read it, fork it, copy from it
> or ignore it: no support, no roadmap, no warranty. MIT licensed, do what you like with it.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

## Pages

Website (testers and introduction) plus the architect product: a desktop studio and a mobile app, both with a live 3D model (three.js / React Three Fiber).

| Sheet | Route | What it shows |
| --- | --- | --- |
| A-01 | `/` | Introduction: problem, how a project runs, features, who the testers are |
| A-02 | `/studio` | Desktop architect studio: savings calculator, upload, booking, live 3D session, report. The original 2D prototype is still at `/architect-app.html` |
| A-03 | `/app` | Architect mobile app in a phone frame (full screen on a real phone) |
| A-04 | `/join` | Focus group sign-up form for testers |
|  | `/join/confirmed` | Confirmation, the email that was "sent", reminder time, .ics calendar download |
| A-05 | `/inbox` | Demo inbox. Use "Skip to…" to move the prototype clock to the day before and receive the reminder |
| A-06 | `/moderator` | Sign-ups per session, places left, support to arrange |

The prototype clock starts at Friday 6 November 2026, 14:00. "Reset demo data" on the sign-up list clears everything.

## Demo script

1. Introduction page, then "Join a focus group as a tester".
2. Press "Sign up" empty to show the validation, then fill it in.
3. Confirmation page shows the confirmation email and the scheduled reminder.
4. Email inbox: press "Skip to …" and the reminder arrives.
5. Sign-up list: the new tester appears in the session with their support needs counted.

## Architect demo (mobile app or studio)

1. Join the live session. Three testers walk the 3D library. Jonas, in a wheelchair, gets stuck at door D1 and the ramp is too steep.
2. Edit: widen D1 to 90 cm, set the ramp to 6 %, move the info desk 70 cm. Each issue turns green and Jonas gets through.
3. Tag an issue: press +, tap the floor, describe it. It also appears in the studio (same browser).
4. Try the camera modes (3D, plan, Jonas's eyes), the heatmap, turning circles and the vision filters.
5. End the session to see the report and the certificate status.

To open the app on your phone, run `npm run dev -- -H 0.0.0.0` and visit `http://<your-laptop-ip>:3000/app` on the same Wi-Fi.

Shared code: `src/lib/building.ts` (building, issues, projects), `src/lib/studioStore.ts` (synced state), `src/components/three/BuildingScene.tsx` (3D), `src/components/arch/parts.tsx` (panels used by both app and studio).

## Licence

MIT, see [LICENSE](LICENSE). This was a class project and nothing more: it is published for anyone to
use, fork or copy as they like, with no support and no warranty.
