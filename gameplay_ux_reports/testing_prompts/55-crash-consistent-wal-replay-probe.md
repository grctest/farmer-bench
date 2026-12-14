# Crash-consistent write-ahead replay - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/55-crash-consistent-wal-replay-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the run store is a WAL-mode SQLite database with full synchronous commits, idempotent ledger posting, checkpoint truncation and a replay cursor, and a paused run can be resumed from its latest snapshot; but there is no recovery card listing Night passes, no post-count ledger, no chain panel beyond a boolean verify, and no clean-run comparison.

## What the prompt asks for

- A Night pass writes a recoverable journal entry before it mutates committed state.
- Replay does not re-post a ledger entry, indemnity, wage or upkeep charge already committed.
- A pass interrupted before commit is applied once on replay, not silently skipped.
- State hashes, row hashes and the run manifest verify after recovery.
- A fresh run from the same seed reproduces the recovered state exactly.
- Teach why reopening a run is different from undoing an in-memory error.
- A Recovery desk card that appears when a run is reopened after an unclean stop, listing Night passes with committed, interrupted or replayed status, the journal entry covering each, and the ledger lines it posted.
- The Integrity desk shows the manifest chain, and Replay shows the resumed season beside a clean run.
- Manual run-open and replay tools with the journal path and resume tick.
- AI job view showing the crash point, replay decisions and the posts it did or did not repeat.
- A Night pass list, a post ledger with counts, a journal entry viewer, a chain panel and a tick-by-tick replay comparison.
- Empty state: "No interrupted run to recover. A crash during Night will appear here."
- Before commitment: the plan names the passes to replay and the charges already committed.
- After commitment: a recovery receipt with "applied once" per pass and the chain verdict.
- Amber "cannot replay safely" when a pass has no journal entry.
- Never hide a repeated charge, a skipped pass or a chain break - each keeps its tick and amount.
- Progressive unlocks: one pass before commit -> an interruption after a wage post -> multiple passes, a broken chain and the clean-run comparison.
- Pass status is icon + word + color, and charge counts are written as "posted once" or "posted twice".
- Hashes are monospaced and the chain panel says "valid" or "broken at N" as text.
- The recovery plan is keyboard reachable and the post ledger can be copied.
- Reduced motion: pass rows settle without a progress sweep; sound is opt-in.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Journal entry before committed mutation | partial | partial | partial | The store is WAL-mode with `synchronous = FULL` (`run-store.ts:308-309`) and JSON artifacts use atomic temp/fsync/rename (`atomic-write.ts:1-42`); no per-pass journal record is exposed
| Exactly-once posting on replay | partial | partial | partial | Postings are content-addressed with `ON CONFLICT DO NOTHING` and a payload-hash mismatch error (`snapshot-storage.ts:142-215`), tracked by watermarks (`snapshot-storage.ts:111-141`); no player surface shows counts
| No lost pass; interrupted pass applied once | no | no | no | Resume reads the latest committed snapshot (`manager.ts:1504-1549`); an uncommitted pass is simply absent, and nothing reports it
| Chain validity after recovery | no | no | partial | The Verify button returns booleans plus a state hash (`RunDetail.tsx:177-200`); there is no chain panel or named break
| Fresh run from the same seed reproduces the state | no | no | partial | Compare shows NAV by day and a same-seed sentence (`CompareScreen.tsx:100-150`); there is no per-tick state-hash comparison
| Recovery card with pass status, journal and posts | no | no | no | Play shows a bare Resume button (`PlayScreen.tsx:494-500`) and a paused sentence (`PlayScreen.tsx:570-571`)
| Post ledger with counts | no | no | no | The run bench shows a ledger row count only (`RunDetail.tsx:431`)
| Journal entry viewer | no | no | no | Day logs and inference requests exist in the store (`run-store.ts:218-232`) but no UI reads them as a journal
| Chain panel | no | no | no | The manifest card is a flat key/value list (`RunDetail.tsx:250-279`)
| Recovered-versus-clean replay comparison | no | no | partial | Replay (`RunDetail.tsx:284-483`) and Compare (`CompareScreen.tsx`) exist separately, not as a recovered-vs-clean tick comparison
| Empty state | no | no | no | No recovery screen exists to host it
| Pre-recovery plan naming passes and posted charges | no | no | no | Resume runs directly with no plan (`PlayScreen.tsx:494-500`; `manager.ts:1300-1306`)
| Recovery receipt "applied once" per pass | no | no | no | Nothing renders a per-pass outcome
| Amber "cannot replay safely" | no | no | no | No pass-level verdict exists
| Never hide a repeated charge, skipped pass or chain break | no | no | no | None of these values is surfaced

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The word "Recovery" already means forced-liquidation recovery sources in the Settlement desk (`settlement-desk.tsx:42, 626-660`); a crash-recovery desk needs a distinct name and copy or the two will be confused.
- Resume is one button: `PlayScreen.tsx:494-500` calls `api.resumeSession` (`client.ts:261-263`) with no explanation of what will replay, and the paused copy at `PlayScreen.tsx:570-571` says only that the session is paused.
- The restore path reads the latest snapshot, the opening state and grid records and fails closed with `RUN_INVALID` (`manager.ts:1504-1549`), but it exposes no per-pass state, journal entry or post list.
- Ledger postings are content-addressed and idempotent (`snapshot-storage.ts:142-215`), yet the UI only shows a ledger row count (`RunDetail.tsx:431`), so "posted twice" can never be seen.
- There is no chain panel: the manifest and archive verify paths exist (`run-manifest.ts:77-130`; `archive.ts:226-258`) but the UI reduces them to booleans (`RunDetail.tsx:190-199`).
- There is no clean-run comparison by tick and hash; Compare is NAV by day plus a same-seed sentence (`CompareScreen.tsx:100-150`).
- The WAL itself is invisible: the archive folds it in server-side (`archive.ts:114-130`) and nothing tells the player a half-written night was made consistent.
- Day logs and incomplete inference requests are stored (`run-store.ts:218-232`) but no journal viewer reads them.
- There is no crash simulation control and no scratch run directory in the UI.

## Proposed UX

- **Recovery desk** card in the Farm Office that appears only when a run is reopened after an unclean stop, with a banner reading "replay, not undo".
- **Night pass list**: one row per pass with status (committed, interrupted, replayed), the journal entry id, and the ledger lines it owns.
- **Post ledger**: each wage, upkeep, indemnity and transfer with a count written as "posted once" or "posted twice", and repeats highlighted.
- **Journal entry viewer**: the write-ahead record with tick, pass and the state version it protects.
- **Chain panel**: state hash, row hashes and manifest seals, with the first invalid link named.
- **Replay comparison**: recovered versus clean run, tick by tick, with the first difference highlighted.
- **Primary flow**: notice the card -> reopen the run -> read the plan (passes to replay, charges already committed) -> confirm -> read the receipt -> compare with a clean run before resuming.
- **Empty state**: "No interrupted run to recover. A crash during Night will appear here."
- **Progressive disclosure**: first one pass interrupted before commit; then an interruption after a wage post where the double-post risk is real; last multiple passes, a broken chain and the clean-run comparison.
- **Finding row**: a repeated charge, a skipped pass or a chain break is held amber with its tick and amount until acknowledged.

## Data and server needs

- A recovery plan from the run store: passes with `{ passId, tick, status: 'committed' | 'interrupted' | 'replayed', journalEntryId, ledgerPostIds }`, derived from snapshots, day logs and inference requests (`run-store.ts:218-232`).
- Post counts grouped by posting id and kind from the ledger evidence, so "posted twice" is a count and not a guess (`snapshot-storage.ts:142-215`).
- Chain panel data: manifest and archive entry hashes plus ledger/event row hashes from `readLedgerEvidence`/`readEventEvidence` (`run-store.ts:176-182`).
- A clean-run comparison: replay the same seed and compare state hashes per tick against the recovered frames (`routes/runs.ts:409-500` has the frame hashes; a replay execution endpoint is needed).
- Expose incomplete inference requests (`listIncompleteInferenceRequests`, `run-store.ts:221`) as interrupted work.
- Keep NAV and scoring engine authority; the UI shows the values.
- No mutating route: recovery is a run-store operation (`manager.ts:1504-1549`), not a UI edit.

## Accessibility

- Pass status is icon + word + color; counts are words ("posted once", "posted twice"), not a bare number.
- Hashes are monospaced and grouped; the chain panel says "valid" or "broken at N" as text.
- The recovery plan is keyboard reachable in pass order, and the post ledger has a copy control.
- Reduced motion: pass rows settle without a progress sweep; sound is opt-in.
- Charges carry units and a currency label, and the tick is always shown beside an amount.

## Player mental model and learnability

- **Prerequisites:** Night charges money, and a run is saved to a directory.
- **Likely misconception:** "reopening the game undoes the night" - the correction is the journal: committed posts stay and interrupted passes replay.
- **First success:** recovering a run and seeing the wage posted exactly once.
- **Teaching order:** journal entry -> exactly-once post -> no lost pass -> chain validity -> clean-run comparison.
- **Safe practice:** a scratch run directory where the crash is simulated and the real season is never touched.

## Usability risks

- **A double post hides in a long ledger** - prevention: each charge shows its count and repeats are highlighted; recovery: open the post's journal entry.
- **A lost pass looks like a finished night** - prevention: every pass has a status and an interrupted pass cannot show "committed"; recovery: the clean-run comparison.
- **Trust risk - the chain looks valid because only the last seal is checked** - prevention: the chain panel verifies every link; recovery: the first break is named.
- **Recovery is mistaken for a rollback** - prevention: the card says "replay, not undo" and shows committed posts; recovery: the comparison view.

## Emotional experience and pacing

- **Before:** unease after an unclean stop.
- **During:** careful attention as the journal is read and passes replay.
- **After:** relief when every charge is once and the chain verifies; a clean finding when not.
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

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A Night pass writes its journal entry before mutating committed state.
- [ ] No ledger entry, indemnity, wage or upkeep is posted twice on replay.
- [ ] An interrupted pass is applied exactly once, never skipped.
- [ ] State hashes, row hashes and the run manifest verify after recovery.
- [ ] A fresh run from the same seed reproduces the recovered state exactly.

## Core dependencies (out of scope)

- Atomic writes and the run store are persistence authority (`atomic-write.ts`; `run-store.ts:308-309`); the UI shows their outcome.
- Journal replay and exactly-once posting are engine authority (`snapshot-storage.ts:142-215`); the UI reports counts and verdicts.
- Manifest and archive verification are persistence authority (`run-manifest.ts:77-130`; `archive.ts:226-258`); the UI names the first broken link.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The word "Recovery" already means forced-liquidation recovery sources in the Settlement desk (`settlement-desk.tsx:42, 626-660`); a crash-recovery desk needs a distinct name and copy or the two will be confused.
  - Resume is one button: `PlayScreen.tsx:494-500` calls `api.resumeSession` (`client.ts:261-263`) with no explanation of what will replay, and the paused copy at `PlayScreen.tsx:570-571` says only that the session is paused.
  - The restore path reads the latest snapshot, the opening state and grid records and fails closed with `RUN_INVALID` (`manager.ts:1504-1549`), but it exposes no per-pass state, journal entry or post list.
  - Ledger postings are content-addressed and idempotent (`snapshot-storage.ts:142-215`), yet the UI only shows a ledger row count (`RunDetail.tsx:431`), so "posted twice" can never be seen.
  - There is no chain panel: the manifest and archive verify paths exist (`run-manifest.ts:77-130`; `archive.ts:226-258`) but the UI reduces them to booleans (`RunDetail.tsx:190-199`).
  - There is no clean-run comparison by tick and hash; Compare is NAV by day plus a same-seed sentence (`CompareScreen.tsx:100-150`).
  - The WAL itself is invisible: the archive folds it in server-side (`archive.ts:114-130`) and nothing tells the player a half-written night was made consistent.
  - Day logs and incomplete inference requests are stored (`run-store.ts:218-232`) but no journal viewer reads them.
  - There is no crash simulation control and no scratch run directory in the UI.
- **Verification:** Wave audit 2026-12-13; spot-checked in source: the resume button, ledger persistence, snapshot restore and manifest verify functions exist; the UI still reduces them to counts and booleans.
