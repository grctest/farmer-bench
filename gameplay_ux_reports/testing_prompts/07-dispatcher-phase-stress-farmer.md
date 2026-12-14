# Dispatcher / phase-budget stress farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/07-dispatcher-phase-stress-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the round budget, the phase name and per-call result codes are visible, and the dispatcher already refuses Night mutations with a clearing phase, rolls a failed batch back and clamps a multi-day sleep, but the Guided Farm has no four-chip day strip, no lock banner listing what still works, no low-budget warning before the phase closes, no batch ticket that proves the rollback, no idempotency surface at all and no clamp readout, so a busy day is honest in the journal but opaque while it is happening.

## What the prompt asks for

- The round budget per phase is visible before it runs out, and a lock names the phase it clears in.
- Night is honest: a mutation is refused with the phase reason, while reads, previews and advancing still work and the screen says so.
- A reused call id with changed arguments is a conflict, and a duplicate never double-posts.
- A batch is all-or-nothing; a failed batch rolls back earlier calls and its ticket shows each row's fate.
- Advancing is bounded: a sleep is clamped to the maximum transitions, shown as clamped, and every phase commits a snapshot and transcript.
- ok, queued, partial, rejected and error map consistently from the engine code to the player status.
- Despite heavy volume, real work completes and the season ends normally.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Phase and rounds left always visible | partial | yes | partial | `farm-summary.tsx:46-60` draws only the current phase chip; `view-model.ts:284-291` and `GameScreen.tsx:763` show "N actions left"; `PlayScreen.tsx:588-593` shows a used/max budget bar from `protocol.ts:1214-1218` |
| Budget warning before exhaustion | no | no | no | Dispatcher emits `ROUND_BUDGET_LOW` only on the last round (`dispatcher.ts:213-232`), and the phase self-closes at the limit (`dispatcher.ts:756-800`); no UI reads the advisory |
| Night lock with clearing phase | partial | partial | no | Engine refuses with `PHASE_NOT_ALLOWED` plus `clearingPhase` (`dispatcher.ts:1170-1180`, `:150-159`); the message is explained only after the fact (`outcome-banner.tsx:111-125`, `:218-220`); `language.ts` has no `PHASE_NOT_ALLOWED` entry |
| What still works at Night | no | no | no | Disabled action buttons carry the reason only as a native tooltip (`GameScreen.tsx:430-438`); no banner enumerates reads, previews or advance |
| Idempotent call id / conflict on reuse | no | no | no | Dashboard `BatchCall` carries only name and args (`protocol.ts:510-518`); the content-addressed key exists server-side (`dispatcher.ts:900-925`) but a changed-argument reuse computes a new key and re-executes, with no conflict code |
| Duplicate never double-posts | partial | partial | partial | The idempotency cache replays an exact duplicate (`dispatcher.ts:960-968`) but is cleared at every phase change (`dispatcher.ts:1577`, `:1603`); the UI shows no duplicate marker |
| Batch all-or-nothing ticket | partial | partial | partial | Engine snapshots and restores on the first failure (`dispatcher.ts:1710-1730`, `:1745-1760`); the journal Receipt lists rows but never marks rolled-back rows or a net zero (`journal-panel.tsx:159-198`); the plan tray has no all-or-nothing warning (`plan-tray.tsx:36-121`) |
| Sleep clamped and shown | no | partial | no | `clampSleepToHorizon` bounds the request (`dispatcher.ts:834-850`) and `clampedToDays` is returned (`dispatcher.ts:1567-1593`), but no frontend file reads it; `wake_in_days` exists only on the Manual `end_phase` schema (`registry/clock.ts:36-47`) |
| Snapshot and transcript per phase | partial | partial | partial | Phase snapshots are the session default (`manager.ts:1220-1221`), transcript entries are recorded per call (`dispatcher.ts:986-993`); History shows them (`history-desk.tsx:49-139`) but no surface confirms "committed" |
| Code to player status agreement | partial | partial | partial | Five-way status exists server-side (`registry-types.ts:435-453`) but the wire exposes only `ok` plus `code` (`protocol.ts:1231-1248`); the UI reclassifies into done / held / failed (`outcome-banner.tsx:20-83`) |
| Heavy volume still finishes the season | partial | partial | partial | Phase auto-close and the `MAX_END_DAY_TRANSITIONS` guard keep the clock bounded (`phase-controller.ts:26`, `dispatcher.ts:1408-1422`); the season recap has no volume or deferral section (`season-recap.ts:295-304`) |

## Gaps

- The day strip is one chip, not four: `PHASE_CLASSES` defines Morning, Afternoon, Evening and Night colors (`farm-summary.tsx:14-23`) but only `view.phase` is rendered (`:46-60`), so there is no sense of where the day sits or what comes next.
- `roundsLeft` is repeated in three places (`GameScreen.tsx:763`, `view-model.ts:286`, `plan-tray.tsx:41-42`) and never changes tone; nothing warns when two rounds remain, and nothing names the work that will be deferred when the phase closes itself.
- The Night refusal is discoverable only by attempting it: a disabled chore is greyed with a tooltip (`GameScreen.tsx:437`), and the good explanation arrives afterwards in the OutcomeBanner (`outcome-banner.tsx:218-220`). There is no persistent lock banner and no list of night-legal reads.
- The journal call log is a capped local list of the last 10 entries (`journal-panel.tsx:151`, `language.ts:78-141`), grouped by day and phase; it has no per-row status chip, no round cost, and the raw calls are hidden behind dev mode (`journal-panel.tsx:261-270`), so a rejected call is not distinguishable from an applied one at a glance.
- The batch composer previews each call (`plan-tray.tsx:107-118`) but never says "all-or-nothing"; after a failure the tray is cleared (`GameScreen.tsx:573`) and the only rollback evidence is a list of codes in the receipt.
- The advance buttons have no confirmation and no preview: `advance()` submits immediately and does not even write a journal entry (`GameScreen.tsx:587-594`), so the Night settlement arrives as a day-recap delta (`day-recap-dialog.tsx:23-58`) rather than as a forecast the player approved.
- No idempotency vocabulary exists for the player; a double click or a replayed plan is indistinguishable from a fresh call.
- `clampedToDays` is engine-only; the Manual sleep form can request up to 30 days (`registry/clock.ts:36-47`) with no shown horizon and no post-hoc clamp statement.

## Proposed UX

- **Day strip in the HUD** (`farm-summary.tsx`): four named chips Morning / Afternoon / Evening / Night with the current one lit and past ones dimmed; a numeric "3 of 5 rounds left" meter with a segmented fill; a lock glyph on Night carrying "changes reopen in Morning". Below it one line: "Night settles the day. Reads and advancing still work."
- **Budget watch state:** when two rounds remain the meter turns amber and expands a one-line list of the queued work that will be deferred ("2 chores will wait for Morning"), each linking to its plan entry. At zero it stays at zero with "deferred, not lost", never blank.
- **Night lock banner** (shown whenever `session.phase === 'night'`): "Night settles the day. Changes reopen in Morning." followed by two short groups - "Still works: read, preview, finish phase, next day" and "Waits for Morning: plant, spray, sell, hire". One button, "Advance to Morning", sits inside the banner.
- **Call log rows** (`journal-panel.tsx`): each row gets a status chip (done / queued / partial / held / failed), the round cost ("1 round"), and the plain sentence; the code moves to a small monospace suffix. Rolled-back rows keep a struck-through amount with "rolled back" instead of disappearing.
- **Batch ticket after a failed plan:** a Receipt titled "Plan did not run" with every row marked applied→rolled back, the single failing reason on top, and a net line reading zero. On success the same ticket reads "3 of 3 applied · 1 round".
- **Advance preview:** pressing Finish phase or Next day opens a small confirmation listing the postings and work the Night will run (see 10), with the current phase and the phase it enters; confirming writes a "Phase advanced" journal entry.
- **Idempotency, player words:** a repeated plan send shows "This plan was already sent - showing the original result" instead of posting twice; if a hidden call id was reused with different arguments the receipt says "same reference, different request - the original result stands".
- **Sleep control in the Manual phase card:** a "Sleep until day" input showing "up to day N (horizon)" before submit, and a result line "You asked for day 400; the run stops at 372" when `clampedToDays` is present.
- **Primary flow:** notice the strip → pick a chore → preview → confirm → read the row and the meter drop → either spend the last rounds or advance with a previewed Night.

## Data and server needs

- Surface `roundBudget` (`protocol.ts:1214-1218`) and `phaseClosing` / the `ROUND_BUDGET_LOW` advisory (`dispatcher.ts:213-232`) on the `TurnResultView`, not only inside the tool envelope.
- Add `clearingPhase` / `expectedRecoveryTick` from `phaseLockRecovery` (`dispatcher.ts:150-159`) to the session view so the strip can name the reopening phase without a failed call.
- Add a per-phase `phaseClosed` flag and the deferred-work summary from `closePhaseAtRoundLimit` (`dispatcher.ts:756-800`) so the strip can say what moved.
- Return `sleep.requestedDays`, `simulatedDays` and `clampedToDays` as a typed field of the advance response instead of nested tool data (`dispatcher.ts:1567-1593`).
- Expose the five-way `ToolStatus` (`registry-types.ts:435-453`) alongside `code` in `ToolEnvelopeSummary` (`protocol.ts:1231-1248`).
- Add an optional `callId` to `BatchCallSchema` (`protocol.ts:510-518`) only if the engine defines reuse-with-different-args as a conflict; today `idempotencyKey` (`dispatcher.ts:900-925`) treats it as a new call.
- Keep `redactSeeds` (`observation.ts:77`) applied; nothing here needs the seed.

## Accessibility

- Keyboard path: the strip chips are buttons; the plan tray reorder buttons already carry `aria-label`s (`plan-tray.tsx:62-87`); focus returns to the failed plan row, not the tray top.
- Status is icon + text + colour: the five statuses use distinct words, never colour alone; the lock is a glyph plus "Night".
- The rounds meter is numeric text with a `progress` fallback (`farm-summary.tsx:73-78` pattern), not only a bar.
- Reduced motion: the phase chip changes instantly; `fb-rise` is already disabled under `prefers-reduced-motion` (`global.css:216-219`), and no clock sweep is proposed.
- Codes are always paired with the plain sentence from `explainCode` (`language.ts:32-38`); the batch ticket is a definition list readable by a screen reader.

## Player mental model and learnability

- **Prerequisites:** the day has phases, each action costs a round, and Night runs the books rather than taking orders.
- **Likely misconception:** that advancing is free and unlimited, or that a rejected call lost the work. The correction is the strip's meter plus the "deferred, not lost" line and the retained log row.
- **First success:** hit the Night lock on purpose, read why, then advance to Morning and finish the deferred chore.
- **Teaching order:** rounds → Night lock → duplicate send → batch rollback → sleep clamp → status words.
- **Safe practice:** a Practice toggle is currently missing from the Guided start form (`GameScreen.tsx:637-733`; Manual has one at `PlayScreen.tsx:397-404`); add it so batches can be tried against previews before the scored run.

## Usability risks

- **A rejected call is mistaken for a lost action** - prevention: the row stays with its code and status chip; recovery: the next valid action is one click from the row.
- **A failed batch is assumed half-applied** - prevention: the ticket marks every row and states net zero; recovery: the log links each row to its receipt.
- **The Night lock is read as a bug** - prevention: the banner names the phase, the clearing phase and what still works; recovery: the advance button sits in the banner.
- **A clamped sleep surprises the planner** - prevention: the maximum day is shown before the confirm; recovery: the receipt states where it stopped.
- **A duplicate send double-counts** - prevention: the existing idempotency cache plus a visible "already sent" receipt; recovery: the original result is replayed, never re-posted.

## Emotional experience and pacing

- **Before:** momentum - a busy day with a full board of chores.
- **During:** focused triage as the meter narrows, with every attempt answered by a row and a code.
- **After:** satisfaction when the recap matches the log; calm when deferred work is named instead of silently dropped.
- **Peak and ending:** the peak is a full phase clearing with the recap reconciling to the call log; the ending is a finished season with no uncommitted phase. Remove frustration: no dead end without a next step.

## Juice and feedback moments

- **Phase advances** (level 1): the chip steps and the new phase is named in text; reduced motion: instant text change; sound: none.
- **Batch rolls back** (level 2): applied rows un-settle in reverse and the net reads zero; reduced motion: final zero; sound: none.
- **Budget exhausts** (level 2): the meter settles at zero while the deferred list expands; reduced motion: static list; sound: one low note, opt-in.
- **Day reconciles** (level 3, milestone): the recap totals align with the call log and a quiet check appears; reduced motion: static check; sound: a quiet chime, opt-in.

## Open questions

- How much of the round budget should a student see before the day strip feels like a spreadsheet?
- Should Night offer a read-only review screen, or is the day recap enough?
- Is a clamped sleep better taught by showing the limit up front or by letting it stop and explaining?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Rounds remaining and any lock's clearing phase are visible in the phase they apply.
- [ ] A Night mutation is refused with the phase reason and a list of what still works.
- [ ] A reused call id with different arguments is a conflict, never a stale replay or a double post.
- [ ] A failed batch leaves no applied row and its ticket shows every row.
- [ ] A sleep request is clamped with the limit shown and the stop day reported.
- [ ] Every phase commits a snapshot and transcript even under heavy call volume.

## Core dependencies (out of scope)

- Round budgets, phase windows, locks and idempotency keys are dispatcher authority (`clock.ts:20-49`, `dispatcher.ts:900-925`); the UI displays them.
- Batch transactionality and rollback are dispatcher behavior (`dispatcher.ts:1710-1798`); the UI shows the ticket.
- Sleep parsing and the maximum end-day transitions are phase-controller authority (`phase-controller.ts:26`); the UI shows the clamp.
- Result-code mapping is tool-layer authority (`registry-types.ts:435-453`); the UI never invents a status.
- Snapshot and transcript commits are persistence behavior (`manager.ts:1220-1221`); the UI reports whether they happened.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The day strip is one chip, not four: `PHASE_CLASSES` defines Morning, Afternoon, Evening and Night colors (`farm-summary.tsx:14-23`) but only `view.phase` is rendered (`:46-60`), so there is no sense of where the day sits or what comes next.
  - `roundsLeft` is repeated in three places (`GameScreen.tsx:763`, `view-model.ts:286`, `plan-tray.tsx:41-42`) and never changes tone; nothing warns when two rounds remain, and nothing names the work that will be deferred when the phase closes itself.
  - The Night refusal is discoverable only by attempting it: a disabled chore is greyed with a tooltip (`GameScreen.tsx:437`), and the good explanation arrives afterwards in the OutcomeBanner (`outcome-banner.tsx:218-220`). There is no persistent lock banner and no list of night-legal reads.
  - The journal call log is a capped local list of the last 10 entries (`journal-panel.tsx:151`, `language.ts:78-141`), grouped by day and phase; it has no per-row status chip, no round cost, and the raw calls are hidden behind dev mode (`journal-panel.tsx:261-270`), so a rejected call is not distinguishable from an applied one at a glance.
  - The batch composer previews each call (`plan-tray.tsx:107-118`) but never says "all-or-nothing"; after a failure the tray is cleared (`GameScreen.tsx:573`) and the only rollback evidence is a list of codes in the receipt.
  - The advance buttons have no confirmation and no preview: `advance()` submits immediately and does not even write a journal entry (`GameScreen.tsx:587-594`), so the Night settlement arrives as a day-recap delta (`day-recap-dialog.tsx:23-58`) rather than as a forecast the player approved.
  - No idempotency vocabulary exists for the player; a double click or a replayed plan is indistinguishable from a fresh call.
  - `clampedToDays` is engine-only; the Manual sleep form can request up to 30 days (`registry/clock.ts:36-47`) with no shown horizon and no post-hoc clamp statement.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
