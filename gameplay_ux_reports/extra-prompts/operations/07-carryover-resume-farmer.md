# Carryover-resume - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/07-carryover-resume-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - paused work is legible only as alert lines and a machine-scoped resume list, while the engine already tracks resume conditions, machine holds, overdue bounds and auto decisions with no Paused rail, condition picker, countdown chips or night recap attribution.

## What the prompt asks for

- A Paused rail in Work Orders: cards with the pause reason, resume condition, days paused, a machine-hold chip and an overdue countdown.
- A condition picker limited to engine-supported conditions in plain language, with "no condition - wait for me" as the default, and a clear action.
- Countdown chips as text plus icon; "paused since day 12" when the engine publishes no remaining count.
- A resume preview naming crew, machine and cost that will be re-bound, plus the queue position effect.
- A cancel preview naming the partial work and costs that will be receipted.
- Night recap entries: "Auto-resumed #31 - condition met" or "Auto-cancelled #44 - overdue 7 days" with a link to the record.
- A per-card history of pauses, condition changes and auto decisions with their days.
- Honest refusal states: condition not met, machine held, condition unsupported, counter unavailable.
- An empty state: "No paused work. Orders pause here when a machine breaks or a crew is missing."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Paused rail with reason and clock | no | partial | partial | Paused rows appear only in a machine's "Repair & resume" list (`equipment-desk.tsx:1040-1078`) via `resumePlan` (`machine-dossier.ts:547-590`); no days-paused or hold is shown |
| Resume condition read back | no | partial | partial | `resumeConditions` is published on the wire (`observe.ts:1651-1689`); `set_resume_conditions` is a specialist tool (`registry/scheduler.ts:1235-1295`) |
| Condition picker in plain language | no | no | no | No UI lists supported gates; only the tool schema description names them |
| Countdown chips (hold, overdue) | no | no | no | `pausedDays`/`overdueDays` are engine helpers (`carry-over.ts:376,543`); neither is on the wire |
| Resume preview (crew, machine, cost) | no | no | no | `resume_work_order` returns a decision envelope (`registry/scheduler.ts:1297-1370`); no preview UI |
| Cancel preview with partial work | no | partial | partial | Generic `cancel_work_order` (`registry/scheduler.ts:486+`); the receipt is a journal code, not a partial-work summary |
| Night recap auto-resume/cancel | no | no | no | `DayRecapDialog` lists generic delta lines only (`day-recap-dialog.tsx:23-47`); night decisions happen in `scheduler/index.ts:2280-2380` |
| Per-card history | no | partial | partial | The journal turns tab keeps local entries (`language.ts:66-160`); no order-scoped history |
| Honest refusal states | partial | partial | partial | Alert lines carry `requires` and `enablingTool` (`observe-views.ts:4262-4335`); `explainCode` is generic (`language.ts:32-38`) |

Legend: yes = a player-facing surface exists; partial = only raw data or a specialist tool; no = nothing in the UI.

## Gaps

- There is no Paused rail. `WorkOrders` appears in Guided Farm only as an alert feed and in Manual as a raw entity list (`PlayScreen.tsx:561-563`).
- `resumePlan` is scoped to one selected machine, so a paused order with no machine binding is invisible; and it shows a status badge plus a sentence (`machine-dossier.ts:512-544`), not the pause day, hold or overdue clock.
- The machine hold (`MACHINE_HOLD_DAYS = 5`, `carry-over.ts:93`), the paused TTL (`AUTO_CANCEL_PAUSED_DAYS = 21`, `:96`) and the overdue bound (`OVERDUE_AUTO_CANCEL_DAYS = 21`, `:114`) are never shown, although a stale binding can be released (`:398-437`).
- Night auto-resume/auto-cancel and overdue priority bumps run silently from the player's view (`scheduler/index.ts:2280-2380`); the recap does not attribute them to a pass or a rule.
- `get_work_order_resume`, `get_night_resume_plan` and `resume_work_order` are not in the guided catalog; a student cannot discover them without the tool index.
- The resume telemetry the engine records (`recordResume`, `registry/scheduler.ts`) is not projected to any screen.
- The `carryover` desk is a different feature - year-boundary balances - and is clearly scoped to "Year boundary" in the finance desk (`finance-desk.tsx:808-830`); it should not be confused with paused work.

## Proposed UX

- **Paused rail (Guided Farm, above the chores, one panel):** cards sorted by overdue urgency - "WO-31 · harvest · F-12 · paused 3 days: seeder broke down", a condition chip ("Resume when soil dry"), "Machine held 2 more days" and "Overdue in 4 days". The rail collapses to one line when empty.
- **Card actions:** "Resume now", "Resume when..." (picker), "Cancel" and "History". Each opens a small sheet inside the card - no new page.
- **Condition picker:** a keyboard list of the engine-supported gates (min soil temperature, max soil moisture, wind below, no rain next ticks) with units and current values, plus "No condition - wait for me" as the default.
- **Resume preview:** "Will re-bind: combine #M-2, operator W-3. Cost: 2 crew hours. Queue position: returns at #4." with a confirm button.
- **Cancel preview:** "Will cancel. Partial work 38% and $420 of costs stay on the field record and in the journal." with a confirm.
- **Night recap section:** after the day recap's delta lines, a "Night decisions" list: "Auto-resumed #31 - condition met (soil moisture 18 mm)", "Auto-cancelled #44 - overdue 7 days", each linking to the order card.
- **Countdown honesty:** when the engine publishes no remaining days, the card shows "Paused since day 12" instead of a guessed number.
- **Empty state:** "No paused work. Orders pause here when a machine breaks or a crew is missing." with a link to the machine list.
- **Manual:** the carry-over form is the existing specialist tool form; add the current condition and the decision envelope to its result display. **AI cockpit:** one log line per paused order with condition evaluation and the last auto decision.

## Data and server needs

- Publish `pausedDays`, `overdueDays`, `machineHoldDaysLeft`, `autoCancelDaysLeft` and the last auto decision per order; the engine already computes them (`carry-over.ts:376,507-560`) - this is a projection, not new policy.
- Type the `workOrders` wire slice (`protocol.ts:1201`) with `resumeConditions`, `pausedDay`, `pausedYearIndex`, `stale`, `dueDay`, `priority` (`observe.ts:1651-1689`).
- Project `get_night_resume_plan` and `resumeTelemetry` into `TurnContext` or the day recap payload so the recap can attribute auto decisions without a tool call.
- Add a resume/cancel receipt to the inbox or `yesterday` activity with order id, day, rule and sunk cost.
- Keep the engine authoritative on the resume decision; the UI may only display `allowed`, `action`, `reason` and `sunkCostCents` returned by `get_work_order_resume` (`registry/scheduler.ts:1161-1233`).

## Accessibility

- Pause, hold and overdue are icon plus text; countdowns read "3 days" and "day 12" with tabular figures.
- The condition picker is a keyboard list that announces the current condition; the card sheet moves focus on open and restores it on close.
- Reduced motion: countdowns update as text and the card leaves the rail without sliding.
- Sound is opt-in: a soft return chime on resume and one low, calm tone on auto-cancel.

## Player mental model and learnability

- **Prerequisites:** the student knows a job can be interrupted by a broken machine or a missing crew.
- **Likely misconception:** "Paused means gone" or "Resume is instant." The card shows the held place and the machine hold.
- **First success:** setting a condition and watching the order resume when it is met.
- **Teaching order:** pause reason -> days paused -> condition -> resume preview -> auto decision in the night recap.
- **Safe practice:** Practice mode; conditions can be cleared and a cancelled order's record stays readable.

## Usability risks

- **A paused order quietly disappears** - prevention: the rail always lists it with its clock; recovery: the night recap and history show where it went.
- **Resume ignores the hold** - prevention: the resume button is disabled with the hold reason; recovery: the machine card shows the remaining hold.
- **A generic cancel bypasses the decision** - prevention: cancel shows its consequence and the auto path is logged; recovery: the history distinguishes player cancel from auto cancel.
- **Trust risk - the countdown is UI arithmetic** - prevention: counters come from engine days; recovery: if missing, the card shows the pause day only.

## Emotional experience and pacing

- **Before:** mild worry - something stopped.
- **During:** reassurance while reading the reason and the clock; the player feels in control of the decision.
- **After:** relief on a clean resume; acceptance on an announced cancel.
- **Peak and ending:** the peak is the condition being met and the job returning; the ending is a quiet rail. Remove the feeling that paused work is punished unpredictably.

## Juice and feedback moments

- **Order pauses** (level 1): the card moves to the rail with the reason chip; reduced motion: instant move; sound: a soft pause note, opt-in.
- **Condition met** (level 2): the chip flips to "met" and the resume button lights; reduced motion: static chip change; sound: a two-note ready cue, opt-in.
- **Auto-cancel** (level 2): a calm receipt rather than a punishment flash; reduced motion: static receipt; sound: one low tone, opt-in.

## Open questions

- Should the player be able to extend a hold or an overdue bound, or only resume sooner?
- Which resume conditions are worth teaching first?
- Should auto-cancel keep the partial work on the field, or only in the record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A resume condition can be set, read back and cleared.
- [ ] Auto-resume happens only when the condition is met and the day bounds allow.
- [ ] The machine hold is honored before resume, and the overdue bound is honored before cancel.
- [ ] No generic cancel or night pass skips the resume decision without an announced reason.
- [ ] Day counters come from the engine or show an honest unavailable state.

## Core dependencies (out of scope)

- The engine owns resume conditions, the auto decision and the hold/overdue bounds (`scheduler/carry-over.ts`, `scheduler/index.ts`); the UI displays them and never decides on its own.
- Night passes and generic cancel paths are engine behavior; the UI can only report and attribute them.
- Work-order state lives in the engine's run state; the rail is a view of it.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - There is no Paused rail. `WorkOrders` appears in Guided Farm only as an alert feed and in Manual as a raw entity list (`PlayScreen.tsx:561-563`).
  - `resumePlan` is scoped to one selected machine, so a paused order with no machine binding is invisible; and it shows a status badge plus a sentence (`machine-dossier.ts:512-544`), not the pause day, hold or overdue clock.
  - The machine hold (`MACHINE_HOLD_DAYS = 5`, `carry-over.ts:93`), the paused TTL (`AUTO_CANCEL_PAUSED_DAYS = 21`, `:96`) and the overdue bound (`OVERDUE_AUTO_CANCEL_DAYS = 21`, `:114`) are never shown, although a stale binding can be released (`:398-437`).
  - Night auto-resume/auto-cancel and overdue priority bumps run silently from the player's view (`scheduler/index.ts:2280-2380`); the recap does not attribute them to a pass or a rule.
  - `get_work_order_resume`, `get_night_resume_plan` and `resume_work_order` are not in the guided catalog; a student cannot discover them without the tool index.
  - The resume telemetry the engine records (`recordResume`, `registry/scheduler.ts`) is not projected to any screen.
  - The `carryover` desk is a different feature - year-boundary balances - and is clearly scoped to "Year boundary" in the finance desk (`finance-desk.tsx:808-830`); it should not be confused with paused work.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
