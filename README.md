# CHEWBACCA

Live translator for one very vocal dog.

Point the camera at Chewbacca, hit **Start Listening**, and when she howls
("woooo"), barks, or whines, a chat bubble appears in the live feed translating
it into English — generated in real time from context (time of day, what she
sounded like, how long she went, whether she's on camera, what she's said
recently). When a translation is wrong, tap **not quite?** and teach the app
what she actually meant — corrections become her permanent vocabulary and shape
every future translation.

Styled in the FLUXE design system (Language 003 — Porcelain by day, Void after
dusk).

## How it works

| Piece | Tech |
| --- | --- |
| Sound detection | TensorFlow.js **YAMNet** in the browser — Howl / Bark / Whimper / Growl classes, hysteresis state machine so one howl = one bubble |
| Dog identification | TensorFlow.js **coco-ssd** on the camera feed — draws the "CHEWBACCA IDENTIFIED" box |
| Translation | **Claude** (`claude-opus-4-8`) via a server route, streamed into the bubble |
| Her memory | localStorage — profile, personality notes, learned vocabulary, chat log |

Nothing leaves your machine except the translation request (sound metadata +
context — never raw audio or video; the one exception is the optional
**Meet Chewbacca** button, which sends a single camera snapshot so Claude can
write her profile).

## Quick start

```bash
npm install
cp .env.example .env.local   # add your ANTHROPIC_API_KEY
npm run fetch-models         # optional: self-host YAMNet under public/models/
npm run dev
```

Open http://localhost:3000, allow mic + camera, press **Start Listening**.

- No `ANTHROPIC_API_KEY`? The app still runs — translations come from canned
  mock lines.
- No self-hosted model? YAMNet loads from the TFHub/Kaggle CDN instead.
- `getUserMedia` needs a secure context: `localhost` works; anything else must
  be HTTPS (on iOS, tap Start Listening — the audio engine must start from a
  tap).

## Demo mode

No dog nearby? `http://localhost:3000/?demo=1&mock=1` shows **Simulate
Howl/Bark/Whine** buttons that push fake detections through the entire real
pipeline (context assembly → API → streaming bubble → corrections) with zero
hardware and zero network. Drop `&mock=1` to keep real Claude translations.

## Teaching her vocabulary

- **not quite?** under any bubble → edit what she actually meant + optional
  context note ("she does this when the mail truck comes"). Saved corrections
  are injected into future prompts as authoritative examples.
- The profile card takes free-form personality notes, and **Meet Chewbacca**
  (camera panel) snapshots her so Claude can describe her for the prompt.

## Tuning detection

All thresholds live in `lib/constants.ts` — onset/release scores, minimum
event length, cooldown between bubbles, RMS gate. The state machine itself is
`lib/audio/detectionMachine.ts` (pure and unit-testable).

## Testing

```bash
npm run typecheck
npm run build
npm run test:e2e   # Playwright with fake mic/camera devices
```

The primary e2e test drives demo+mock mode end-to-end (simulate howl → bubble
streams → correct it → vocabulary persists across reload). The mic test
verifies the real pipeline reaches the listening state and skips itself in
environments where the YAMNet CDN is unreachable. If your Playwright version
doesn't match an installed browser, point at a system Chromium with
`PLAYWRIGHT_CHROMIUM_PATH=/path/to/chrome`.
