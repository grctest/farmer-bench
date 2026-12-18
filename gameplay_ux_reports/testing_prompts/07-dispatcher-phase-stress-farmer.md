# Dispatcher / phase-budget stress - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/07-dispatcher-phase-stress-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current HUD does show the phase and a numeric budget: `RoundPips` keeps the exact count in text and an aria-label and turns amber at two rounds (`src/_astro/src/components/game/farm-summary.tsx:73-107`), `dayClockState` produces a one-sentence boundary line including "Night is settling: reads and previews stay open, changes wait for morning" (`src/_astro/src/components/game/day-clock.tsx:26-52`), `clampSleepDays` pins a sleep to 30 days and the season horizon with a visible warning in the dialog (`day-clock.tsx:58-70,223-228`), and `GuardStrip` names each locked tool and the phase it clears in (`farm-summary.tsx:114-148`). The action dialog shows "Uses 1 round · N left" before commit and keeps a receipt (`action-dialog.tsx:347-351,492-588,1065`). What is missing is a *call log*, a *lock banner* that lists what still works, a surviving *batch ticket* with per-row fates, an idempotency surface, and a status word rendered from the envelope. Under heavy volume the player still learns the outcome only after the fact in the journal (`journal-panel.tsx`), not while triaging.

## What the prompt asks for

- Round budget per phase visible before it runs out; a lock names the phase that clears it.
- Night is honest: mutations refused with the phase reason while reads, previews and advancing still work, and the screen says so.
- Idempotency: a reused call id with changed arguments is a conflict, a duplicate never double-posts, and the original call is shown.
- Batches are all-or-nothing, with a ticket showing each row's fate and net effect (zero on rollback).
- Advancing is bounded: a sleep is clamped to the maximum transitions and shown as clamped; every phase commits a snapshot and transcript.
- Codes map consistently from engine code to ok / queued / partial / rejected / error.
- Day strip with four phase chips, rounds meter, lock icon; plus call log, batch composer, lock banner, budget warning, day recap and empty state.
- The deal visible before commitment: round cost, rounds after, all-or-nothing warning and each row's predicted outcome.
- A busy day still completes real work and the season finishes normally.
- Accessibility: keyboard day strip and batch composer, focus returns after a rejection, icon+word+colour status, 360 px two-line strip, axe-clean.

## Current UX support

Legend: **yes** = a player-facing surface reads the engine value; **partial** = reachable but buried, incomplete, or only after the fact; **no** = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rounds remaining shown before exhaustion | yes | partial | partial | `farm-summary.tsx:73-107` numeric `left/total`; `:243-246` in the HUD; `day-clock.tsx:145-151` |
| Low-budget warning names blocked work | partial | no | no | `farm-summary.tsx:77-101` amber at ≤2; no blocked-work list |
| Lock names its clearing phase | partial | partial | no | `GuardStrip` `farm-summary.tsx:114-148`; `day-clock.tsx:35-41` boundary line |
| Night mutation refused with phase reason | partial | partial | no | `day-clock.tsx:35-41`; refusal copy via `language.ts:1064-1079`; no banner |
| What still works at Night is listed | partial | no | no | One sentence in `day-clock.tsx:36`; no enabled shortlist or three-action banner |
| Idempotency conflict shown with both calls | partial | partial | no | `language.ts:1115-1221` carries `ignoredArgs`/codes; `journal-panel.tsx` shows a conflict only when just happened |
| Batch ticket with per-row fate and net zero | partial | no | no | `settlement-preview.ts:321-345` itemizes a waterfall; `journal-panel.tsx` last receipts; no batch all-or-nothing ticket |
| Sleep clamp shown before confirm | yes | partial | no | `clampSleepDays` `day-clock.tsx:58-70`; "Pinned to the season end" `:223-228`; wake day `:72-78,219-221` |
| Status word from the envelope | partial | partial | partial | `language.ts:7-...` code text; no component renders ok/queued/partial/rejected/error as a chip |
| Snapshot and transcript per phase reported | partial | partial | partial | `history-desk.tsx:569-651` commits with day/phase/tick; no in-game "committed" state |
| Day recap and empty state | partial | no | no | `day-recap-dialog.tsx:26-77,143-247`; no "No calls yet this phase" state |
| Round cost and post-call rounds before send | yes | partial | no | `action-dialog.tsx:347-351` "Uses 1 round · N left"; no post-call number on the confirm face |
| Keyboard path and focus return after rejection | partial | partial | no | `action-dialog.tsx:262-285` Escape/focus/Cmd-Enter; `useFocusTrap` on the sleep dialog `day-clock.tsx:147` |

## Gaps

- **The day strip is inside Run details.** The four-chip `PhaseStrip` is rendered at `farm-summary.tsx:336` inside the `<details>` block opened at `:267`; during play the HUD shows a single phase stamp (`:204-214`) plus `RoundPips`, not Morning/Midday/Evening/Night with the current one lit.
- **No lock banner.** The Night explanation is a sentence in the sleep dialog (`day-clock.tsx:35-41,166-168`) and a line in a refused outcome; nothing on the HUD says "Night settles the day. Changes reopen in Morning. Reads, previews and advancing still work" with those three real controls.
- **The budget warning has no blocked-work list.** `RoundPips` turns amber at `left <= 2` (`farm-summary.tsx:77-101`) but never names the queued work that will not fit or states that deferred work is kept. `plan-tray.tsx:41-44` counts calls and rounds but predicts no outcome.
- **Batches are not transactional in the UI.** `PlanTray` offers "Run plan / Preview plan / Clear" with reorder and remove (`plan-tray.tsx:68-124`), but there is no all-or-nothing warning and no ticket that survives to show each row's fate; `settlement-preview.ts:321-345` itemizes a single settlement, not a batch call list.
- **No call log.** Rows in the journal keep the last receipt and last turns; there is no per-call plain-word tool, status chip, code, round cost and receipt link, and no reconciliation footer against the meter.
- **No idempotency surface.** Call ids are generated client-side; no screen lists them or lets the player reuse one from a log, so "the original result stands" cannot be shown beside a conflict.
- **The status word is dropped.** `language.ts:1064-1079` explains codes but no component renders the envelope's ok/queued/partial/rejected/error as a distinct chip; the player sees an ok flag and a code.
- **No empty state.** Nowhere is there "No calls yet this phase. Rounds remaining: N." on the journal or day strip.
- **A clamped sleep loses its numbers after confirm.** The dialog pins and names the wake day (`day-clock.tsx:219-228`), but the boundary receipt only says "Day N settled…" (`day-clock.tsx:85-121`), never "asked 12, stopped at 5".
- **Disabled actions do carry a reason.** `action-dialog.tsx:368-371` renders `action.reason` and `lease-renewal-wizard.tsx:273-362` uses `title={reason}` on disabled offers - a pattern the batch and lock surfaces should copy.

## Proposed UX

Promote existing pieces; add no new desk.

- **Always-visible day strip** under the HUD: lift `PhaseStrip` out of Run details (`farm-summary.tsx:336`) into the main HUD row; four chips as buttons with `aria-current="step"`, a numeric meter `7 of 10 actions left` (pips `aria-hidden`, as `RoundPips` already does at `:79-104`), and a lock chip `Night · clears Morning` fed by `GuardStrip` data (`:114-148`).
- **Lock banner** above the action dock when `dayClockState().night` (`day-clock.tsx:34-36`): "Night settles the day. Changes reopen in Morning. Reads, previews and advancing still work." Three chips are real controls - `Read farm`, `Preview a plan`, `Advance to Morning` - with the advance button inside the banner. Escape closes it and returns focus to the strip.
- **Budget warning at two rounds:** replace the amber count with a sentence - "2 rounds left. Queued: 3 chores (approx. 1 round). Deferred work is kept, not lost." The estimate comes from `planRounds(plan)` already used by `plan-tray.tsx:42`; "approx." is honest because the dispatcher decides.
- **Call log tab in the journal:** rows newest first - icon + plain-word action, status chip (applied / queued / partial / refused / error), code beside its sentence from `explainCode` (`language.ts:1064-1079`), `1 round` cost, "Receipt" opening the stored envelope; a status filter and a footer reconciling rounds used to the phase meter. Empty state: "No calls yet this phase. Rounds remaining: N."
- **Batch composer** in `PlanTray`: each row keeps its label/detail (`:52-97`) and gains a predicted outcome chip from the last preview plus an honest all-or-nothing note. The confirm block shows round cost, rounds after and the warning before "Run plan".
- **Batch ticket that stays** until dismissed: one row per call with applied / refused / rolled back, the single failing reason, net effect (zero on rollback), rounds spent, and "Fix row 2" / "Run the rest". Reuse `settlement-preview.ts:321-345` line itemization.
- **Idempotency picker** in the call log: "Retry this call" reuses the row's id with the same arguments; changed arguments show "This call id was already used with different arguments. The original result stands." beside both rows.
- **Clamp receipt:** "Asked for 12 days; stopped at 5 - the season ends on day 340. Woke on day 340." from the values `clampSleepDays` already computes (`day-clock.tsx:58-78`).

Primary flow: notice the strip → lock or budget warns → choose from the enabled shortlist → confirm → row settles with status and the meter drops once → day recap reconciles with the log.

## Data and server needs

- A call-log projection over the session transcript: plain-word action, status, code, round cost, charged-round flag and receipt reference, bounded to the last N turns.
- The still-allowed tool list (or a read-only flag per tool) in the phase-lock payload so the banner lists real controls rather than a canned sentence (`day-clock.tsx:36`).
- `requestedDays`, `clampedToDays`, `simulatedDays` and wake reason on the sleep result, read by the receipt; today the client clamps before confirm (`day-clock.tsx:58-70`).
- A per-row `applied | kept | refused | rolled-back` outcome with the failing index, or transactional batch semantics; `settlement-preview.ts` can itemize a waterfall but not a call batch.
- The envelope's status word projected into `ToolEnvelopeSummary` and rendered as a chip.
- `roundBudget.left` absent must read "unavailable", not 0 - follow `PublishedValue` pattern in `irrigation-pass-wizard.tsx:243-250`.
- Per-phase snapshot and transcript commit status so the HUD can say "committed"; `history-desk.tsx:569-651` already lists commits after the fact.

## Accessibility

- Phase chips are buttons with `aria-current`, reachable by Tab; the lock banner closes on Escape and returns focus to the strip (`action-dialog.tsx:262-285` shows the same Escape/focus pattern).
- The rounds meter is text first (`aria-label="N of M actions left this phase"`, pips `aria-hidden`) as `RoundPips` already does (`farm-summary.tsx:79-104`).
- Status is icon + word + colour (applied, queued, partial, refused, error), never colour alone; codes always sit beside `explainCode` text (`language.ts:1064-1079`).
- At 360 px the strip wraps to two lines, the batch ticket scrolls vertically only, and log rows stack status under the action name.
- Reduced motion: the phase stamp changes instantly; no meter sweep or row stagger. The receipt is `aria-live="polite"` (`action-dialog.tsx:1065`); announce results politely.
- 44 px targets on reorder/remove and banner controls; `plan-tray.tsx:69-94` currently uses small `size="sm"` buttons, so wrap targets for touch.

## Player mental model and learnability

- **Prerequisites:** a day has ordered phases; every submitted round costs something; Night is not a playable phase.
- **Likely misconception:** advancing is free and unlimited, and a refused call was refunded. Correction: the strip's numeric meter plus an explicit "1 round spent, refused" on the log row.
- **First success:** hit the Night lock, read why, press the advance inside the banner, and finish the work in Morning.
- **Teaching order:** rounds → Night lock → idempotency → batch rollback → sleep clamp → status codes.
- **Safe practice:** Practice mode; previews are free (`plan-tray.tsx:108-115`), the plan can be previewed before running, and advancing is confirmed in the sleep dialog (`day-clock.tsx:128-268`).

## Usability risks

- **A rejected call is mistaken for a lost action** - prevention: the log keeps the row, code and status; recovery: "Retry" and "Next valid action" sit on the row.
- **A partial batch is assumed fully rolled back** - prevention: the ticket states per row "kept" or "refused" and the net effect; recovery: the log links each row and the plan is not cleared until the ticket is dismissed.
- **The Night lock is read as a bug** - prevention: the banner names the phase, reason and what still works (`day-clock.tsx:35-41`); recovery: the advance button is inside it.
- **A clamped sleep surprises the planner** - prevention: the max wake day and "Pinned to the season end" are shown before confirm (`day-clock.tsx:219-228`); recovery: the receipt says where it stopped.
- **The budget meter reads as zero when unpublished** - prevention: "Rounds unavailable" when `left` is missing; recovery: the last envelope in the log carries the number.
- **A disabled option hides its reason** - prevention: copy `action.reason` (`action-dialog.tsx:368-371`) onto every disabled lock/batch row; recovery: the enabling control is one click away.

## Emotional experience and pacing

- **Before:** momentum - a busy day with a visible plan and a meter that can be trusted.
- **During:** focused triage as the meter narrows; each attempt answers immediately with a status and a code sentence.
- **After:** satisfaction when the recap reconciles with the log; calm when deferred work is explicitly kept.
- **Peak and ending:** the peak is a full phase clearing with recap totals matching the call log; the ending is a finished season with no uncommitted phase. Remove frustration: no dead end without a next step.

## Juice and feedback moments

- **Phase advances** (level 1): the chip steps and names the new phase in under 250 ms; reduced motion: instant text change; sound: none. Manual and AI modes stay at 1/0 (`juice.ts:11-16`).
- **Budget exhausts** (level 2): the meter settles at zero while the deferred list expands; reduced motion: static list; sound: one low note, opt-in.
- **Batch row refused** (level 2): the row takes a warning tone and the net line recomputes to zero; reduced motion: final state; sound: none.
- **Day reconciles** (level 3, earned): recap totals align with the log and a quiet check appears (`day-recap-dialog.tsx:143-247`); reduced motion: static check; sound: a quiet chime, opt-in.

## Open questions

- How much of the four-phase budget should a student see before it reads like a spreadsheet?
- Should Night offer a read-only "review" screen, or is the day recap (`day-recap-dialog.tsx:249-...`) enough?
- Is a clamped sleep better taught by showing the limit before confirm or by stopping and explaining after?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:492-588`).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Rounds remaining and any lock's clearing phase are always visible in the phase they apply.
- [ ] A Night mutation is refused with the phase reason and a list of what still works.
- [ ] A reused call id with different arguments is a conflict with both calls shown, never a stale replay or double post.
- [ ] A batch ticket states each row's outcome and the net effect; no row is silently discarded.
- [ ] A sleep shows the limit before confirm and the stop day after (`day-clock.tsx:223-228`).
- [ ] Every phase's snapshot and transcript commit is reported, not silently assumed.
- [ ] No raw tool name, JSON or bare call id appears in the log or composer; rows read in farm words.
- [ ] The rounds meter is a number, an unpublished budget reads "unavailable", and each refusal states its round cost.
- [ ] The day strip and batch dialog are keyboard-complete, 360 px overflow-free and axe-clean.

## Core dependencies (out of scope)

- Round budgets, phase windows, locks and idempotency keys are dispatcher authority; the UI displays them.
- Batch transactionality and rollback semantics are dispatcher behaviour; the UI can only show the ticket the server publishes.
- Sleep parsing and maximum end-day transitions are phase-controller authority; the UI shows the clamp already computed in `day-clock.tsx:58-70`.
- Result-code mapping is tool-layer authority (`language.ts:7-...`); the UI never invents a status.
- Snapshot and transcript commits are persistence behaviour; `history-desk.tsx:569-651` reports them after the fact, and an in-game commit flag needs a server projection.
