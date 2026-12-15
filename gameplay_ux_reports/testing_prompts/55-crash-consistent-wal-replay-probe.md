# Crash-consistent write-ahead replay probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/55-crash-consistent-wal-replay-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the run store is genuinely WAL-backed and a paused run can be resumed from the Play screen, while committed snapshots, save cursors, Night-close rows and a replay inspector are visible, but there is no Recovery desk, no crash simulation, no Night-pass list with `committed`/`interrupted`/`replayed` states, no post-count ledger and no clean-run comparison.

## What the prompt asks for

- A Night pass writes a recoverable journal entry before it mutates committed state.
- Exactly-once posting: replay does not re-post a wage, upkeep, indemnity or transfer already committed.
- No lost pass: a pass interrupted before commit is applied once on replay, not skipped.
- Chain validity: state hashes, row hashes and the run manifest verify after recovery.
- Replay determinism: a fresh run from the same seed reproduces the recovered state exactly.
- A learning goal: the student can explain why reopening a run differs from undoing an in-memory error.
- A Recovery desk card that appears after an unclean stop: Night passes in order with `committed`, `interrupted` or `replayed`, the journal entry covering each, and the ledger lines it posted.
- An Integrity manifest chain and a Replay view comparing the resumed season with a clean run.
- Manual run-open and replay tools with the journal path and resume tick.
- An AI job view of the crash point, replay decisions and posts repeated or not.
- A recovery preview naming the passes to replay and the charges already committed, and the round cost of resuming.
- A recovery receipt kept on the desk: seal, "applied once" per pass, post counts, chain verdict and "Compare with a clean run".
- Amber "cannot replay safely" for a pass with no journal entry, and the run stays paused.
- Never hide a repeated charge, a skipped pass or a chain break - each keeps its tick and amount.
- Progressive unlocks: one pass -> an interruption after a wage post -> multiple passes, a broken chain and the comparison.
- Accessibility: icon + word + colour, "posted once"/"posted twice" in words, monospaced hashes, keyboard-reachable plan, copyable ledger, reduced motion, opt-in sound.
- At 360 px the pass list and post ledger scroll in their own panes with no horizontal overflow.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| A durable journal / WAL before committed state | yes | yes | yes | SQLite runs in WAL mode (`run-store.ts:318-320`); archives fold the WAL in before hashing (`archive.ts:108-142`) |
| Reopen a paused run | partial | yes | no | Play screen shows Resume for a paused session (`PlayScreen.tsx:495-502`); server route `/api/sessions/:sessionId/resume` (`routes/sessions.ts:76-78`) gated on `resumable` (`manager.ts:1444-1449`, flag at `:553`, `:672`) |
| Resume restores committed state | yes | yes | no | Resume calls `restore(session)` from the committed snapshot (`manager.ts:1444-1449`); branch in practice mode starts from a committed snapshot (`:1451-1485`) |
| Recovery card listing interrupted passes | no | no | no | No recovery component; paused copy is one sentence (`GameScreen.tsx:793`, `PlayScreen.tsx:567-575`) |
| Night pass status: committed / interrupted / replayed | partial | no | no | Day recap lists Night Close steps with `done`/`waiting`/`blocked`/`not published` (`day-recap-dialog.tsx:25-84`), not pass-level journal states |
| Journal entry behind a pass | no | no | no | No journal-entry viewer; the Integrity desk says WAL replay rows have no published slice (`integrity-desk.tsx:1947`) |
| Post ledger with counts ("posted once/twice") | partial | partial | no | Finance close row shows net, revenue, expenses and posting count (`day-recap-dialog.tsx:52-59`); no per-charge kinds or counts |
| Charge kinds: wage, upkeep, indemnity, transfer | no | no | no | Payroll preview is explicitly not published (`day-recap-dialog.tsx:60-68`); ledger postings are listed generically (`integrity-desk.tsx:456-600`) |
| Chain panel: every link, first break named | partial | partial | no | Run verify returns manifest/archive booleans and a state hash (`RunDetail.tsx:190-228`); no per-link chain |
| Clean-run comparison from the same seed | partial | partial | no | Replay frames and frame diff exist (`RunDetail.tsx:311-511`); no second clean run is replayed side by side |
| Preview before recovery | no | no | no | Resume has no preview; the button is the whole action (`PlayScreen.tsx:495-502`) |
| Recovery receipt | no | no | no | No receipt; resume returns a session view |
| Crash simulation | no | no | no | No kill/interrupt control |
| Empty state | no | no | no | "No interrupted run to recover..." is absent |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- **Recovery is a button, not a drill.** Resume restores from a snapshot (`manager.ts:1444-1449`), but the player sees no plan, no journal entries and no list of what will be applied.
- **No crash surface.** There is no way to interrupt a Night pass at a chosen point, so the most interesting failure - a crash between two passes - cannot be produced.
- **No pass-level states.** The Night Close rows are process steps (`day-recap-dialog.tsx:25-70`), not journal-covered passes with `committed`/`interrupted`/`replayed`.
- **No post counts.** The posting count exists only as a total (`day-recap-dialog.tsx:58`); wages, upkeep, indemnity and transfers are not separated, and a double post cannot be read as "2".
- **No journal entry viewer.** A pass has no entry id, tick or state version to inspect, and the Integrity desk explicitly says WAL replay rows are not projected (`integrity-desk.tsx:1947`).
- **No chain panel per link.** Verification is a boolean pair plus one state hash (`RunDetail.tsx:196-221`), not a seal list naming the first break.
- **No clean-run comparison.** Replay of the same run is available, but a fresh run from the same seed is not run beside the recovered one.
- **No receipt.** "Applied once" per pass and the chain verdict have nowhere to persist.
- **A pass without a journal entry has no honest state.** Nothing renders "cannot replay safely" and nothing keeps the run paused with a next action.

## Proposed UX

- **Entry:** a `Recovery` card at the top of the Integrity desk that appears only when a run is reopened after an unclean stop, with an empty state: "No interrupted run to recover. A crash during Night will appear here."
- **Header:** run name, resume tick, and one line: "Replay, not undo - committed posts stay, interrupted passes are applied once."
- **Pass list:** one row per Night pass in order, with a status chip (`committed`, `interrupted`, `replayed`, `cannot replay`), the journal entry id as a link, and the ledger lines it owns. An interrupted pass can never show `committed`.
- **Crash control:** a `Simulate an unclean stop` disclosure with a pass picker, clearly marked as a scratch run. It kills between passes and leaves the run paused and inspectable.
- **Recovery plan (preview):** before Replay, a list of the passes that will be applied, the charges already committed that must not repeat, and the round cost of resuming. The Replay button is the only commitment.
- **Post ledger:** grouped by charge kind (wage, upkeep, indemnity, transfer), each with its amount, tick and count in words - "posted once" or "posted twice". A missing count reads "unavailable", never zero.
- **Journal entry viewer:** tick, pass, state version protected, and the postings it covers; opened from a pass row.
- **Chain panel:** state hash, row hashes and manifest seals, with the first invalid link expanded and later links marked "not checked past the break".
- **Recovery receipt (stays on the desk):** seal, "applied once" per pass, post counts, chain verdict and "Compare with a clean run".
- **Replay comparison:** recovered versus clean run from the same seed, tick by tick, with the first difference highlighted and both values kept.
- **Primary flow:** notice the card -> read the interrupted pass -> open its journal entry -> preview the plan -> Replay -> read the receipt -> open the post ledger -> verify the chain -> compare with a clean run -> finish with the run unpaused.
- **Progressive disclosure:** one interrupted pass first; a wage-post interruption next; multiple passes, a broken chain and the comparison last.

## Data and server needs

- A per-pass journal projection: pass id, tick, status, journal entry id, state version, and owned posting ids. Today no WAL replay row is published (`integrity-desk.tsx:1947`).
- Post counts by charge kind, not only a total (`day-recap-dialog.tsx:58`).
- A recovery plan endpoint: passes to apply, charges already committed, round cost, without resuming.
- A crash injection for scratch runs, or a documented way to simulate an unclean stop.
- Manifest seals per link with an invalid index, extending `verifyRun` (`RunDetail.tsx:190-228`).
- A clean-run replay from the same seed with per-tick state hashes for comparison.
- A receipt record persisted to the journal.

## Accessibility

- Pass status is icon + word + colour, and charge counts are written "posted once"/"posted twice".
- Hashes are monospaced and the chain panel exposes "valid" or "broken at N" as text.
- The recovery plan is keyboard reachable, and the post ledger can be copied.
- Reduced motion: pass rows settle without a progress sweep; sound is opt-in.
- Keyboard path: recovery card -> pass list -> Replay -> receipt -> post ledger -> chain panel -> compare. Escape dismisses the comparison and returns focus to Replay with the run still paused.
- At 360 px the pass list and post ledger scroll in their own panes, charge counts read as text, and no row forces horizontal scroll; axe stays serious/critical clean with the receipt open.

## Player mental model and learnability

- **Prerequisites:** Night charges money and a run is saved to a directory.
- **Likely misconception:** "reopening the game undoes the night." The correction is the journal: committed posts stay and interrupted passes replay.
- **First success:** recovering a run and seeing the wage posted exactly once.
- **Teaching order:** journal entry -> exactly-once post -> no lost pass -> chain validity -> clean-run comparison.
- **Safe practice:** a scratch run directory where the crash is simulated and the real season is never touched.

## Usability risks

- **A double post hides in a long ledger** - prevention: each charge shows its count and repeats are highlighted; recovery: open the post's journal entry.
- **A lost pass looks like a finished night** - prevention: every pass has a status and an interrupted pass cannot show `committed`; recovery: the clean-run comparison.
- **Trust risk - the chain looks valid because only the last seal is checked** - prevention: the chain panel verifies every link; recovery: the first break is named.
- **Recovery is mistaken for a rollback** - prevention: the card says "replay, not undo" and shows committed posts; recovery: the comparison view.
- **A missing journal entry reads as "nothing to post"** - prevention: a pass with no entry says "cannot replay safely", never a zero charge; recovery: the pass row and the paused run.
- **The resume control is disabled with no visible reason** - prevention: Resume stays disabled with "chain not verified" or "comparison pending" in text under it; recovery: the chain panel names the first break.

## Emotional experience and pacing

- **Before:** unease after an unclean stop - the student does not know what the night already charged.
- **During:** careful attention as the journal is read and the passes replay; the receipt should feel like a settlement, not a slot machine.
- **After:** relief when every charge is once and the chain verifies; a clean finding when it does not.
- **Peak and ending:** the peak is the post ledger showing every charge at one; the ending is the clean-run comparison matching. Remove the fear that reopening will cost money twice.

## Juice and feedback moments

- **Journal replays** (level 1): pass rows move from interrupted to replayed with their entry id; reduced motion: rows appear replayed; sound: none.
- **Exactly-once confirmed** (level 2): each charge settles at a count of one and the chain panel verifies; reduced motion: static values; sound: one quiet low tone, opt-in.
- **Double post or lost pass - a finding** (level 3): the row is held amber with its amount and tick until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should a student ever choose which passes to replay, or is recovery always automatic?
- How much of the journal should be visible before it becomes noise?
- Is a clean-run comparison the clearest determinism proof for a student?

## Acceptance criteria

- [x] A student can read a Night summary without JSON: the day recap lists the Night Close order with plain states and money (`day-recap-dialog.tsx:25-84`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - Resume has neither (`PlayScreen.tsx:495-502`).
- [x] The result is visible in the journal and inspectable - committed snapshots and save cursors are shown (`history-desk.tsx:442-509`).
- [ ] A Night pass writes its journal entry before mutating committed state - WAL exists (`run-store.ts:318-320`), but no per-pass journal entry is projected.
- [ ] No ledger entry, indemnity, wage or upkeep is posted twice on replay - only a total posting count is shown (`day-recap-dialog.tsx:58`).
- [ ] An interrupted pass is applied exactly once, never skipped - pass states are not published.
- [ ] State hashes, row hashes and the run manifest verify after recovery - verify returns booleans and one state hash (`RunDetail.tsx:190-228`).
- [ ] A fresh run from the same seed reproduces the recovered state exactly - replay exists but no clean-run comparison.
- [ ] The recovery plan is shown before replay with the passes to apply and charges already committed, and the receipt stays on the desk after.
- [ ] A pass without a journal entry is held visible as "cannot replay safely" and the run stays paused.
- [ ] Charge counts render "posted once"/"posted twice" in words, and a missing count is "unavailable", not zero.
- [ ] The chain panel names the first invalid link, not just the last seal.
- [ ] At 360 px there is no horizontal overflow, the comparison is keyboard complete, and a test asserts the wage is not posted twice.

## Core dependencies (out of scope)

- Atomic writes and the run store are persistence authority; the UI shows their outcome (`run-store.ts:318-320`, `persistence/archive.ts:108-142`).
- Journal replay and exactly-once posting are engine authority; the UI reports counts and verdicts.
- Manifest and archive verification are persistence authority; the UI names the first broken link.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
