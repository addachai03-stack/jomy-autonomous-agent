# JOMY Autonomous Agent

JOMY is a private, iPhone-first Hindi/Hinglish AI chat and task-planning PWA with a humanoid-inspired animated orb and optional voice input.

## Current capabilities
- Black-and-gold mobile interface with ready, listening, thinking and speaking states.
- Text chat through the separately deployed Cloudflare Worker API.
- Tap-to-speak where the browser supports Web Speech Recognition; iPhone keyboard dictation is the fallback.
- Optional hands-free wake phrase mode. It is opt-in, requires the page to stay open, and depends on browser speech-recognition support.
- Local task queue (up to 30 items), task planning, retry and status display. Task records are stored on this device.
- Personal memory (up to 15 short facts) stored only in this browser on this device. Facts are sent as limited chat context; users can add/remove facts. Explicit “Mera naam … hai” and “Yaad rakho …” statements are captured locally. Credential-like facts such as passwords, OTPs, tokens, card security codes and Aadhaar/PAN numbers are rejected.
- Installable PWA shell with offline fallback for static assets. PWA cache v42 uses versioned app.js/styles.css URLs and network-first loading for the shell to avoid an old Safari service worker mixing newer HTML with older scripts/styles; existing device-local tasks, checklists, memories, and tokens are not cleared.

## API
The PWA default endpoint is:

`https://jomy-autonomous-agent-api.addachai03.workers.dev/api/agent/chat`

The standalone Worker source is `src/worker.js`. It exposes:
- `GET /health` — configuration readiness status.
- `POST /api/agent/chat` — authenticated chat.
- `POST /api/agent/plan` — authenticated task-plan generation.

The browser sends JSON over HTTPS and the owner bearer token in the Authorization header. The owner token is held in session storage for the active browser session and is removed from legacy persistent storage on migration; it must never be committed to source or shared in chat. The Worker uses the Workers AI binding and an `AGENT_OWNER_TOKEN` secret. `ALLOWED_ORIGIN` must match the production PWA origin.

## Task queue behavior
Tasks can be added from the task panel or by sending `Task: …` in chat. If a request is generic (for example, `Kal ke 3 important kaam ka plan banao`) and gives no actual task names, JOMY requests those details with an inline `SAVE & PLAN` form rather than fabricating meetings or projects. Chat requests without real task names also ask for clarification. Submitted details remain local on the device until sent to the authenticated planning API. Previously saved task titles and plans are not rewritten. JOMY generates a suggested plan; it does not execute external actions. Plans that require messaging, financial actions, purchases, publishing, deletion, or account changes are marked unsupported/blocked. No task is reported completed without trusted confirmation. The owner can manually mark a READY plan as IN PROGRESS or DONE, pause it back to READY, and REOPEN a manually done task. Manual statuses persist on the same iPhone across refreshes and do not use or imply an external integration, execution, or automated verification. Task Queue 2.2 adds a per-step, manually checked checklist for READY, IN PROGRESS, and DONE plans. Checkmarks and an x/y progress meter are stored with the task on this device, survive refreshes, and stay with the plan when the owner pauses/reopens it. Marking all steps checked never automatically changes the task to DONE or executes anything. If a plan is replaced, its prior checkmarks are cleared instead of being mapped onto unrelated steps. Task Queue 2.3 adds a live dashboard showing Total, Pending, In Progress, and Done, with tappable cards that filter the same local task list without editing its records. Pending includes not-started, waiting, failed, and blocked tasks; In Progress includes manually started and legacy running tasks; Done includes manually completed and legacy succeeded tasks. The dashboard refreshes its counts on adds, updates, deletes, checklist checks, and task transitions. New tasks automatically switch the filter back to Total so they remain visible. Task data, user-set statuses, and checklist progress remain intact.

## Safety boundaries
- No MCP bridge or Telegram integration is exposed by this Agent.
- No email, Calendar, WhatsApp, phone-control, financial actions, purchases, publishing, deletion, or arbitrary external execution.
- The separate JOMY Personal MCP service is independent and is not modified by this repository.
- Personal memory is local browser storage, not encrypted cloud sync or a server-side account profile. Clearing browser site data removes it. Do not store passwords, OTPs, tokens, financial credentials or sensitive identifiers.
- No secrets, database records, or external account credentials belong in the repository.
- Production Worker and Pages deployments require separate explicit approval.

## Local development and checks
Requires Node.js/npm and Wrangler:

```sh
npm install
npm test
npm run check:api
npm run dev:api
```

Configure the Workers AI binding, `AGENT_OWNER_TOKEN`, and `ALLOWED_ORIGIN` locally before testing the Worker. Never commit secret values.

## Voice limitations
Voice recognition is browser-dependent. Hands-free begins only after a user tap and microphone permission. Some iPhone Safari versions do not expose the Web Speech Recognition API; use the iOS keyboard microphone in the message field if voice recognition is unavailable. When the PWA is backgrounded, JOMY pauses recognition and attempts to resume after the page returns to the foreground. iOS may suspend microphone access or speech recognition while backgrounded or locked, so always-on background wake-word listening is not guaranteed.


## Faceless Avatar + Platform Controls (development branch)
- Homepage avatar is a faceless humanoid SVG with left-to-center entrance, idle motion, and listening/thinking/speaking states.
- Platform selector lets the owner select an iOS or Android device profile. Selecting another platform does not remotely connect another phone; open the app on that device and grant its own permissions.
- Microphone, notifications, and location are opt-in and request permission from the current browser/OS. The app stores the local preference, not precise location data.
- Android APK workflow: GitHub Actions → Build Android APK → Run workflow (or push to the feature branch). Download the generated debug APK from the workflow Artifacts. This is a debug build, not a Play Store release.
- iPhone/iPad: install the PWA from Safari's Share → Add to Home Screen. A signed native iOS IPA requires Apple signing credentials and is not produced by the Android workflow.


## Latest PWA build work (feature branch)
The deployed web app source lives in `pwa/`; the current feature branch updates that directory directly. The homepage includes a faceless humanoid avatar that enters from the left and settles into an idle animation. iOS and Android are selectable device profiles. Microphone, notifications and location are independently opt-in and invoke the current device's browser/OS permission prompts. Choosing iOS while on Android (or vice versa) does not remotely connect a second device; each device must open the PWA and approve its own permissions.

The Android APK workflow packages the `pwa/` directory using Capacitor. A debug APK is intended for device testing only. iOS use remains the installable Safari PWA; a native signed iOS IPA requires Apple signing credentials.
