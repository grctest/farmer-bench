# Dispatcher / phase-budget stress - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/07-dispatcher-phase-stress-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the round budget, the current phase and a Night refusal are visible, and the dispatcher already reports failure locks with their clearing phase, clamps a multi-day sleep to the horizon and dedupes call ids; but the Guided Farm has no always-visible day strip, no lock banner listing what still works, no low-budget warning that names blocked work, no surviving batch ticket, no call log and no idempotency surface, so a busy day is honest only after the fact in the journal.

## What the prompt asks for

- Budgets visible before they run out, with a lock that names the phase it clears in.
- An honest Night: mutations refused with the phase reason, while reads, previews and advancing still work and the screen says so.
- Idempotency: a reused call id with changed arguments is a conflict, a duplicate never double-posts, and the original call is shown.
- Batches all-or-nothing, with a ticket showing each row's fate and the net effect (zero when rolled back).
- Bounded advancing: a sleep is clamped to the maximum transitions, shown as clamped, and every phase commits a snapshot and transcript.
- Consistent codes: ok, queued, partial, rejected and error map from the engine code to the player status.
- A day strip with four phase chips, a rounds meter, a lock icon, a call log, a batch composer, a lock banner, a budget warning, a day recap and an empty state.
- The deal visible before commitment: round cost, rounds after, all-or-nothing warning and each row's predicted outcome.
- The year still ends: real work completes and the season finishes normally despite volume.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Round budget visible before it runs out | partial | yes | partial | `farm-summary.tsx:72-112` round pips with `N/total` text; `farm-summary.tsx:250`; `PlayScreen.tsx:584-593` budget bar; `AIScreen.tsx:55` shows phase only |
| Low-budget warning names the blocked work | partial | partial | no | `farm-summary.tsx:52-61` turns the count amber at <=2; no blocked-work list anywhere |
| Lock reports its clearing phase | partial | partial | no | `farm-summary.tsx:119-155` GuardStrip `clears {clearingPhase}` inside Run details; `dispatcher.ts:148-157` derives it from the clock |
| Night mutation refused with a phase reason | partial | partial | no | `dispatcher.ts:1244-1264` `PHASE_NOT_ALLOWED`; `outcome-banner.tsx:268-282` "Night is closed for changes"; `outcome-banner.tsx:517-519` |
| What still works at Night is listed | no | no | no | `day-clock.tsx:34-35` states reads and previews stay open in one sentence; no list, no enabled shortlist |
| Idempotency conflict is visible and traceable | partial | partial | no | `dispatcher.ts:911-965` content-addressed keys; `journal-panel.tsx:204-208` shows "call id conflict" only when it just happened |
| Batch is all-or-nothing with a per-row ticket | no | no | no | `dispatcher.ts:1806-1818` "Calls apply independently in order... one rejection never discards the others' effects"; receipt rows `journal-panel.tsx:194-252` |
| Sleep clamp is shown | partial | partial | no | `day-clock.tsx:57-69` pre-confirm clamp and `:222-227` pinned notice; `dispatcher.ts:1663-1676` returns `clampedToDays`, unread by the UI |
| Codes map to one player status | partial | partial | partial | `language.ts:3-23` (OK, QUEUED, PARTIAL_FILL, ROUND_BUDGET_EXHAUSTED); `outcome-banner.tsx:30-74` held/ok sets; `protocol.ts:4215-4216` status field |
| Snapshot and transcript per phase | partial | partial | partial | `RunDetail.tsx:312-434` replay frames; `history-desk.tsx:420`; no in-game commit status |
| Day recap and empty state | partial | no | no | `day-recap-dialog.tsx:25-70` Night-close rows, `:141-245` settled work; no "No calls yet this phase" state |

Legend: yes = the surface exists and reads the engine value; partial = reachable but buried, incomplete or only after the fact; no = absent from that surface.

## Gaps

- **The day strip is not a strip.** The four-chip `PhaseStrip` lives inside the "Run details" disclosure (`farm-summary.tsx:338`), so during play the player sees one phase stamp (`farm-summary.tsx:213-223`), not Morning/Midday/Evening/Night with the current one lit.
- **No lock banner.** The only Night explanation arrives inside a refused outcome (`outcome-banner.tsx:517-519`); nothing on the HUD says "Night settles the day; changes reopen in Morning; reads, previews and advancing still work".
- **The budget warning is colour-only.** `RoundPips` (`farm-summary.tsx:72-112`) turns amber at <=2 with the count as text, but there is no list of the queued work that will not fit and no statement that deferred work is safe.
- **Phase-close metadata is never rendered.** `dispatcher.ts:207-226` builds `phaseClosing` and a "call end_phase before the budget closes" note; no Astro component reads them, so a phase can close without a prior UI warning.
- **The sleep receipt loses the clamp.** The dialog clamps before confirming (`day-clock.tsx:57-69`), but the turn toast says "Slept up to N days" (`GameScreen.tsx:716`) and never reads `sleep.clampedToDays`, `requestedDays` or `simulatedDays` (`dispatcher.ts:1663-1676`).
- **Batches are not transactional.** The dispatcher snapshots the session (`dispatcher.ts:1796`) but applies every call and keeps earlier effects when a later one fails; the journal can only show a rollback marker when an individual tool rolled itself back (`journal-panel.tsx:209-215`).
- **No call log.** The journal keeps the last receipt plus the last ten turn entries grouped by day (`journal-panel.tsx:185-191`); there is no per-call row with plain-word tool, status chip, code, round cost and a receipt link.
- **No idempotency surface.** Call ids are generated in `plan.ts:45-55`, but no screen lists them or lets the player reuse one from the log; the "original result stands" half of a conflict is not shown beside the new call.
- **A rejected call is not stated as round-spent.** Night and other rejections charge the round (`dispatcher.ts:1252-1261` with `chargeRound: countRound`), yet receipt rows only read debit/credit (`journal-panel.tsx:223`), so the cost of a refusal is invisible.
- **The status word is dropped.** `ToolEnvelopeSummary.status` exists (`protocol.ts:4215-4216`) but no component renders ok/queued/partial/rejected/error; the player sees codes and an ok flag.
- **No empty state.** There is no "No calls yet this phase. Rounds remaining: N." anywhere on the journal or day strip.

## Proposed UX

- **Day strip, always visible under the HUD** (`farm-summary.tsx`): four phase chips as buttons (Morning, Midday, Evening, Night), the current one lit with `aria-current="step"`, a numeric rounds meter `7/10` with pips, and a lock chip `Night · clears Morning` when applicable. The existing `PhaseStrip` is promoted out of Run details rather than duplicated.
- **Lock banner** above the action dock when `phase === 'night'` or a lock is active: "Night settles the day. Changes reopen in Morning. Reads, previews and advancing still work." with three chips - `Read farm`, `Preview a plan`, `Advance to morning` - each a real control, the advance button inside the banner. Dismissible with Escape, focus returns to the strip.
- **Budget warning at 2 rounds** replaces the amber count with a small inline sentence: "2 rounds left. Queued: 3 chores (approx. 1 round). Deferred work is kept, not lost." The queued estimate comes from `planRounds` (`plan.ts:128-131`), and "approx." is used because the dispatcher decides.
- **Call log tab in the journal**: rows newest first - icon + plain-word action, status chip (applied / queued / partial / refused / error), code in secondary text with its plain sentence, `1 round` cost, and "Receipt" opening the stored envelope. A filter row for status, and a footer reconciling rounds used against the phase meter.
- **Batch composer** (the Plan tray): each row keeps its label, call count and detail (`plan-tray.tsx:39-43`), and gains a predicted-outcome chip from the last preview plus an "all-or-nothing" note that is honest about the current dispatcher (rows can apply independently). The confirm block shows round cost, rounds after and the warning.
- **Batch ticket that stays** in the dialog until dismissed: one row per call with applied / refused / rolled back, the one failing reason, net effect, rounds spent, and next steps "Fix row 2" and "Run the rest".
- **Idempotency picker**: in the call log, "Retry this call" reuses the row's call id with the same arguments (a cached replay), while changing arguments shows "This call id was already used with different arguments. The original result stands." beside both calls.
- **Clamp receipt**: after a sleep, a receipt line "Asked for 12 days; stopped at 5 - the season ends on day 340. Woke on day 340." using `requestedDays`/`clampedToDays`/`simulatedDays`.

Primary flow: notice the strip -> the lock or budget warns -> choose from the enabled shortlist -> confirm -> the row settles with a status and the meter drops once -> the day recap reconciles the log.

## Data and server needs

- Project `phaseClosing` and `phaseClosed` into `TurnResultView` and the HUD so the close warning is not invented client-side (`dispatcher.ts:207-226`, `:733-740`, `:840-853`).
- Add the still-allowed tool list (or a read-only flag per tool) to the `PHASE_NOT_ALLOWED` details so the lock banner lists real controls (`dispatcher.ts:1244-1264`).
- Carry `roundsUsed` and the charged-round flag on each envelope row so "1 round spent, refused" is provable (`dispatcher.ts:1689-1691`).
- Surface `sleep.requestedDays`, `clampedToDays`, `simulatedDays` and `wakeReason` in the UI type (`protocol.ts:616` already has `simulatedDays`).
- Either make `invokeBatch` transactional or publish a per-row `applied`/`kept` outcome with the failing index; today the session snapshot is not used to restore (`dispatcher.ts:1796-1818`).
- A bounded call-log projection (last N turns with call ids, codes, costs) over the existing session transcript rather than a new store.
- Keep the budget honest when unpublished: `roundBudget.left` absent must read "unavailable", not `0`.

## Accessibility

- The phase chips are buttons with `aria-current`, reachable by Tab, and Enter advances only when the chip is the current "next" action; the lock banner closes on Escape and returns focus to the strip.
- The rounds meter is text first (`7 of 10 actions left` as the accessible name, pips `aria-hidden`) as `RoundPips` already does (`farm-summary.tsx:84-88`).
- Status is icon + word + colour (applied, queued, partial, refused, error), never colour alone; the receipt rows keep their plain sentence before the raw code.
- At 360 px the strip wraps to two lines (phase name + rounds, then lock), the batch ticket scrolls vertically only, and the call-log rows stack their status under the action name.
- Reduced motion: the phase stamp changes instantly; no meter sweep, no row stagger. Announce results with `aria-live="polite"` (the receipt already uses it in `action-dialog.tsx:912`).

## Player mental model and learnability

- **Prerequisites:** a day has ordered phases; every submitted round costs something; Night is not a playable phase.
- **Likely misconception:** that advancing is free and unlimited, and that a refused call was refunded. The correction is the strip's meter plus an explicit "1 round spent, refused" on the row.
- **First success:** hit the Night lock, read why, press the advance inside the banner, and finish the work in Morning.
- **Teaching order:** rounds -> Night lock -> call-id replay -> batch outcome -> sleep clamp -> status codes.
- **Safe practice:** Practice mode; previews are free, the plan can be previewed before running, and advancing is confirmed in the sleep dialog.

## Usability risks

- **A refused call is mistaken for a lost action** - prevention: the row keeps its code and status; recovery: "Retry" and "Next valid action" sit on the row.
- **A partial batch is assumed to be fully rolled back** - prevention: the ticket states per row "kept" or "refused" and the net effect; recovery: the log links each row and the plan is not cleared until the ticket is dismissed.
- **The Night lock is read as a bug** - prevention: the banner names the phase, the reason and what still works; recovery: the advance button is inside it.
- **A clamped sleep surprises the planner** - prevention: the maximum wake day is shown under the stepper before confirm (`day-clock.tsx:222-227`); recovery: the receipt says where it stopped.
- **The budget meter is read as zero when unpublished** - prevention: "Rounds unavailable" when `roundsLeft` is missing; recovery: the last envelope in the log carries the number.

## Emotional experience and pacing

- **Before:** momentum - a busy day with a visible plan.
- **During:** focused triage as the meter narrows; each attempt answers immediately with a status.
- **After:** satisfaction when the recap reconciles with the log, calm when deferred work is explicitly kept.
- **Peak and ending:** the peak is a full phase clearing with recap totals matching the call log; the ending is a finished season with no uncommitted phase. Remove frustration: no dead end without a next step.

## Juice and feedback moments

- **Phase advances** (level 1): the phase chip steps and names the new phase in under 250 ms; reduced motion: instant text change; sound: none.
- **Budget exhausts** (level 2): the meter settles at zero while the deferred list expands; reduced motion: static list; sound: one low note, opt-in.
- **Batch row refused** (level 2): the row settles to a warning tone and the net line recomputes; reduced motion: final state; sound: none.
- **Day reconciles** (level 3, earned): recap totals align with the log and a quiet check appears; reduced motion: static check; sound: a quiet chime, opt-in.

## Open questions

- How much of the four-phase budget should a student see at once before it reads as a spreadsheet?
- Should the Night ever offer a read-only review screen, or is the day recap enough?
- Is a clamped sleep better taught by showing the limit before confirm, or by stopping and explaining after?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Rounds remaining and any lock's clearing phase are always visible in the phase they apply.
- [ ] A Night mutation is refused with the phase reason and a list of what still works.
- [ ] A reused call id with different arguments is a conflict with both calls shown, never a stale replay or a double post.
- [ ] A batch ticket states each row's outcome and the net effect, and no row is silently discarded.
- [ ] A sleep request shows the limit before confirm and the stop day after.
- [ ] Every phase commits a snapshot and transcript even under heavy volume, and the UI reports it.
- [ ] No raw tool name, JSON or bare call id appears in the call log or composer; rows read in farm words.
- [ ] The rounds meter is a number, an unpublished budget reads "unavailable", and every refusal states its round cost.
- [ ] The day strip and batch dialog are keyboard-complete, 360 px overflow-free and axe-clean.

## Core dependencies (out of scope)

- Round budgets, phase windows, locks and idempotency keys are dispatcher authority (`dispatcher.ts`, `engine/clock.ts:20-47`); the UI displays them.
- Batch transactionality and rollback semantics are dispatcher behaviour; the UI shows the ticket.
- Sleep parsing and maximum end-day transitions are phase-controller authority; the UI shows the clamp.
- Result-code mapping is tool-layer authority (`tools/tool-codes.ts`); the UI never invents a status.
- Snapshot and transcript commits are persistence behaviour; the UI only reports whether they happened.
