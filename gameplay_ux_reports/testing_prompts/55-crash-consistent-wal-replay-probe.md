# Crash-consistent write-ahead replay probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/55-crash-consistent-wal-replay-probe.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported — the persistence layer is genuinely write-ahead (`src/farmbench/persistence/run-store.ts:321-323`), archives fold the WAL in before hashing (`src/farmbench/persistence/archive.ts:110-145`), a paused run resumes from a committed snapshot (`src/_elysia/app/src/sessions/manager.ts:1464-1471`, `:1681`), and the Run detail "Records" tab publishes the save cursor, catalog binding and a committed-snapshot table with state hashes (`src/_astro/src/islands/RunDetail.tsx:913-966`). The Integrity desk's "Try it" drawer even catalogues a **Replay** family — "Does a repeated call post twice?" (`src/_astro/src/game/integrity-plan.ts:347-357`). But none of that is a *crash/recovery drill*: there is no Recovery desk, no way to kill a process mid-Night, no per-pass `committed`/`interrupted`/`replayed` states, no post-count ledger by charge kind, no per-link chain panel, and no clean-run comparison. The desk states the gap honestly: "WAL replay rows have no published slice" (`src/_astro/src/components/game/integrity-desk.tsx:1990`). The current Replay family is about tool-call dedupe, not WAL/Night-pass replay.

## What the prompt asks for

- A Night pass writes a recoverable journal entry before it mutates committed state.
- Exactly-once posting: replay does not re-post a wage, upkeep, indemnity or transfer already committed.
- No lost pass: a pass interrupted before commit is applied once on replay, not skipped.
- Chain validity: state hashes, row hashes and the run manifest verify after recovery.
- Replay determinism: a fresh run from the same seed reproduces the recovered state exactly.
- Learning goal: explain why reopening a run differs from undoing an in-memory error.
- A Recovery desk card after an unclean stop: ordered Night passes with `committed`/`interrupted`/`replayed`, the covering journal entry and the ledger lines it posted.
- An Integrity chain panel and a Replay view comparing the resumed season with a clean run.
- Manual run-open/replay tools with the journal path and resume tick.
- An AI job view of the crash point, replay decisions and repeated/not-repeated posts.
- A recovery plan shown before replay (passes to apply, charges already committed, round cost) and a receipt that stays on the desk.
- Amber "cannot replay safely" for a pass with no journal entry; the run stays paused.
- Charge counts in words ("posted once"/"posted twice"), a first-broken-link chain verdict, 360 px panes, keyboard-complete comparison.

## Current UX support

Legend: yes = fully served today; partial = a fragment is visible or doable but the player task is incomplete; no = nothing in the dashboard serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Durable WAL before committed state | yes | yes | yes | `PRAGMA journal_mode = WAL` (`run-store.ts:321-323`); WAL folded before archive hash (`archive.ts:110-145`) |
| Reopen a paused run | partial | yes | no | Resume button for paused sessions (`PlayScreen.tsx:529-535`); route `/api/sessions/:sessionId/resume` (`routes/sessions.ts:83-85`); guard `resumable && paused` (`manager.ts:1464-1466`) |
| Resume restores committed state | yes | yes | no | `restore(session)` reads latest snapshot/opening state (`manager.ts:1681`, `:1695-1713`); catalog pin checked at resume (`:1708-1712`) |
| Recovery card after unclean stop | no | no | no | Paused copy is one sentence (`GameScreen.tsx:795-796`); no recovery component anywhere |
| Night-pass states committed/interrupted/replayed | partial | no | no | Night Close rows are `done`/`waiting`/`blocked`/`not published` process steps (`day-recap-dialog.tsx:13-84`), not journal-covered passes |
| Journal entry behind a pass | no | no | no | No entry-id/tick/state-version viewer; "WAL replay rows have no published slice" (`integrity-desk.tsx:1990`) |
| Post ledger with counts in words | partial | partial | no | Newest postings are listed with phase and entries (`integrity-desk.tsx:536-564`); "Night settlement" is explicitly not a per-obligation receipt (`:566-572`); a total posting count exists (`day-recap-dialog.tsx:59`) |
| Charge kinds wage/upkeep/indemnity/transfer | no | no | no | Payroll preview "not published" (`day-recap-dialog.tsx:61-68`); postings carry only memo, phase and account lines (`integrity-desk.tsx:548-560`) |
| Chain panel, first break named | partial | partial | no | Verify publishes manifest/archive booleans, one state hash and a single invariant verdict (`RunDetail.tsx:820-879`); no per-link seal list |
| Clean-run comparison from same seed | partial | partial | no | Replay frames, state hashes and frame diff exist (`RunDetail.tsx:390-520`); Compare aligns two runs but computes no combined rank (`CompareScreen.tsx:62`) |
| Preview before recovery | no | no | no | Resume is a bare button (`PlayScreen.tsx:529-535`); no plan endpoint |
| Recovery receipt on the desk | no | no | no | No receipt; resume returns a session view |
| Crash / interrupt simulation | no | no | no | No kill or mid-Night interruption control |
| Probe-family audit of replay (dedupe) | partial | partial | partial | "Try it - integrity probes" drawer with a Replay family keyed off `dedupe: cached/conflict` witness (`integrity-plan.ts:347-357`, `:471-485`; `integrity-desk.tsx:1920-1992`) |
| Empty state "No interrupted run to recover" | no | no | no | No recovery card to carry it |

## Gaps

- **Recovery is a button, not a drill.** Resume restores a snapshot (`manager.ts:1464-1471`, `:1681`), but no plan, no journal entries and no list of what will be applied is shown (`PlayScreen.tsx:529-535`).
- **No crash surface.** Nothing can interrupt a Night pass at a chosen point, so the central fantasy — a death between two passes — cannot be produced.
- **No pass-level states.** Night Close rows are four fixed process steps (`day-recap-dialog.tsx:26-70`); none carries a journal id, tick, state version or `interrupted` state.
- **No post counts by kind.** Postings are a flat newest-first list with account lines (`integrity-desk.tsx:542-563`); a double charge cannot be read as "posted twice", and the Night settlement is explicitly not a receipt (`:566-572`).
- **No journal-entry viewer.** A pass has no entry id or state version to open, and the desk names the missing slice (`integrity-desk.tsx:1990`).
- **No per-link chain panel.** Verification is a manifest/archive boolean pair, one state hash and one invariant verdict with the first thrown boundary message (`RunDetail.tsx:820-879`); earlier links are not enumerated.
- **Closest existing probe is the wrong seam.** `probeAttempts` reads `dedupe: cached/conflict` from the journal witness (`integrity-plan.ts:471-485`) — tool-call replay, not WAL/Night-pass replay. A student cannot use it to prove exactly-once ledger posting.
- **No clean-run comparison.** Replay inspects one run's frames (`RunDetail.tsx:390-520`); Compare aligns two runs by day and refuses a combined rank (`CompareScreen.tsx:62`, `:142-151`), but never replays a fresh same-seed run beside the recovered one.
- **No receipt, no "cannot replay safely" state.** Nothing holds an amber pass row, keeps the run paused with a next action, or persists an "applied once" verdict.

## Proposed UX

Reuse the existing building blocks rather than adding a new desk: host the drill inside the **Integrity desk** ("Try it — integrity probes" drawer, `integrity-desk.tsx:1920-1992`) and the **Replay** panel (`RunDetail.tsx:390-520`).

- **Entry / empty state:** a `Recovery` card at the top of the Integrity probes drawer, shown only after an unclean stop; otherwise "No interrupted run to recover. A crash during Night will appear here."
- **Header:** run name, resume tick and the line "Replay, not undo — committed posts stay, interrupted passes are applied once."
- **Pass list:** one row per Night pass in order with a status chip (`committed`, `interrupted`, `replayed`, `cannot replay`), a journal-entry link (id, tick, state version) and the posting ids it owns. An interrupted pass can never render `committed`.
- **Crash control:** a scratch-only "Simulate an unclean stop" disclosure with a pass picker; it stops between passes and leaves the run paused and inspectable.
- **Recovery plan (preview):** before Replay, list the passes that will be applied, the charges already committed that must not repeat, and the round cost. Replay is the sole commitment.
- **Post ledger:** grouped by wage/upkeep/indemnity/transfer with amount, tick and count in words — "posted once"/"posted twice"; a missing count is "unavailable", never 0. Reuse the postings list at `integrity-desk.tsx:542-563`.
- **Chain panel:** extend the Boundaries tab (`RunDetail.tsx:820-879`) with state hash, row hashes and manifest seals; expand the first invalid link and mark later links "not checked past the break".
- **Recovery receipt (stays on the card):** seal, "applied once" per pass, post counts, chain verdict and "Compare with a clean run".
- **Replay comparison:** reuse `ReplayPanel` (`RunDetail.tsx:390-520`) with a second clean same-seed run, tick by tick, first difference highlighted, both values kept; `CompareScreen`'s "no combined rank" wording stays.
- **Primary flow:** notice card → read interrupted pass → open journal entry → preview plan → Replay → read receipt → post ledger → chain panel → compare → finish unpaused.
- **Progressive disclosure:** one interrupted pass → an interruption after a wage post → multiple passes, a broken chain and the comparison.

## Data and server needs

- A per-pass journal projection: pass id, tick, status, entry id, state version and owned posting ids — today WAL replay rows are explicitly unpublished (`integrity-desk.tsx:1990`).
- Post counts by charge kind, not only a total (`day-recap-dialog.tsx:59`).
- A recovery-plan endpoint returning passes to apply, already-committed charges and round cost without resuming.
- A crash-injection hook for scratch runs, or a documented unclean-stop simulation.
- Per-link manifest/archive seals with a first-invalid index, extending `VerifyRunView` (`protocol.ts:780-797`).
- A clean-run replay from the same seed with per-tick state hashes for comparison.
- A receipt record persisted to the journal; the existing witness vocabulary (`integrity-plan.ts:406-420`) is the natural home.
- Privacy: hashes are provenance fields but safe to display (`redact.ts:26-45`); never expose a hidden seed or raw tool arguments on the recovery card.

## Accessibility

- Pass status is icon + word + colour; counts read "posted once"/"posted twice"; hashes are monospaced with copy controls.
- The chain panel emits "valid" or "broken at N" as text, never colour alone.
- Keyboard path: recovery card → pass list → Replay → receipt → post ledger → chain panel → compare. Escape dismisses the comparison and returns focus to Replay with the run still paused.
- The recovery plan is reachable and the post ledger copyable; receipt values are announced politely.
- Reduced motion: pass rows settle without a progress sweep; no stamp animation on the seal; sound opt-in.
- At 360 px the pass list and post ledger scroll in their own panes, counts read as words, no row forces horizontal scroll; axe serious/critical clean with the receipt open.

## Player mental model and learnability

- **Prerequisites:** Night charges money and a run is saved to a directory.
- **Likely misconception:** "reopening the game undoes the night." Correction: the journal — committed posts stay, interrupted passes replay.
- **First success:** recovering a run and seeing the wage posted exactly once.
- **Teaching order:** journal entry → exactly-once post → no lost pass → chain validity → clean-run comparison. The existing Recovery probe family gives a warm-up in tool-call dedupe before the harder WAL case.
- **Safe practice:** a scratch run directory where the crash is simulated and the real season is untouched.

## Usability risks

- **A double post hides in a long ledger** — prevention: each charge shows its word count and repeats are highlighted; recovery: open the post's journal entry.
- **A lost pass looks like a finished night** — prevention: every pass has a status and an interrupted pass cannot show `committed`; recovery: the clean-run comparison.
- **Trust risk — the chain looks valid because only the last seal is checked** — prevention: verify every link and name the first break; recovery: expand the broken link. Today only a boolean pair and one hash are published (`RunDetail.tsx:820-856`).
- **Recovery is mistaken for a rollback** — prevention: the card says "replay, not undo" and shows committed posts; recovery: the comparison view.
- **A missing journal entry reads as "nothing to post"** — prevention: "cannot replay safely", never a zero charge; recovery: the pass row and paused run.
- **The Resume control is disabled with no visible reason** — prevention: keep it disabled with "chain not verified"/"comparison pending" in text beneath; recovery: the chain panel names the first break.

## Emotional experience and pacing

- **Before:** unease after an unclean stop — the student does not know what the night already charged.
- **During:** careful attention as the journal is read and the passes replay; the receipt should feel like a settlement, not a slot machine.
- **After:** relief when every charge is once and the chain verifies; a clean finding when it does not.
- **Peak and ending:** the peak is the post ledger showing every charge at one; the ending is the clean-run comparison matching. Remove the fear that reopening will cost money twice.

## Juice and feedback moments

- **Journal replays** (level 1): pass rows move from interrupted to replayed with their entry id; reduced motion: rows appear replayed; sound: none.
- **Exactly-once confirmed** (level 2): each charge settles at a count of one and the chain panel verifies; reduced motion: static values; sound: one quiet low tone, opt-in.
- **Double post or lost pass — a finding** (level 3): the row is held amber with its amount and tick until acknowledged; reduced motion: static held row; sound: none — this must not feel like a reward.

## Open questions

- Should a student ever choose which passes to replay, or is recovery always automatic?
- How much of the journal should be visible before it becomes noise?
- Is a clean-run comparison the clearest determinism proof for a student, or does a single post-count ledger teach exactly-once better?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation — Resume currently has neither (`PlayScreen.tsx:529-535`).
- [ ] The result is visible in the journal/inbox and inspectable — committed snapshots and the save cursor are shown (`RunDetail.tsx:913-966`).
- [ ] A Night pass writes its journal entry before mutating committed state — WAL exists (`run-store.ts:321-323`), but no per-pass entry is projected.
- [ ] No ledger entry, indemnity, wage or upkeep is posted twice on replay — only a total count exists (`day-recap-dialog.tsx:59`).
- [ ] An interrupted pass is applied exactly once, never skipped — pass states are unpublished.
- [ ] State hashes, row hashes and the manifest verify after recovery — only booleans, one hash and one invariant verdict (`RunDetail.tsx:820-879`).
- [ ] A fresh run from the same seed reproduces the recovered state exactly — replay exists but no clean-run comparison.
- [ ] The recovery plan is shown before replay with passes to apply and charges already committed, and the receipt stays on the desk after.
- [ ] A pass without a journal entry is held visible as "cannot replay safely" and the run stays paused.
- [ ] Charge counts render "posted once"/"posted twice" in words; a missing count is "unavailable", not zero.
- [ ] The chain panel names the first invalid link, not just the last seal.
- [ ] At 360 px there is no horizontal overflow, the comparison is keyboard complete, and a test asserts the wage is not posted twice.

## Core dependencies (out of scope)

- Atomic writes, WAL mode and the run store are persistence authority; the UI shows their outcome (`run-store.ts:321-323`, `archive.ts:110-145`).
- Journal folding and exactly-once posting during replay are engine authority; the UI reports counts and verdicts.
- Manifest/archive verification and invariant checks are validity authority; the UI names the first broken link.
- Crash injection that truly kills a process mid-pass cannot be faked by the client; it needs an engine/server hook.
- Any value the engine does not publish (notably WAL replay rows, `integrity-desk.tsx:1990`) keeps an honest unavailable state instead of a UI estimate.
