# Paused TTL and overdue bump - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/13-paused-ttl-overdue-bump-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine enforces a 21-day paused TTL, a capped nightly priority bump and a 21-day overdue horizon, and the counters are now published in the carryover observation, but they appear only as generic rows in the Finance desk; there is no Paused/Overdue rail, TTL bar, bump chip, rescue actions or Night recap.

## What the prompt asks for

- A Paused/Overdue rail in Work Orders with cards: "Paused 3 of 7 days", "Priority +1 of +2", an overdue badge and repair/resume actions.
- Counters visible before acting: status, days used and days left.
- A paused order cancels at its TTL bound and not before.
- The nightly bump is capped, and the cap is shown.
- An overdue order cancels at its own horizon with a receipt.
- Resume follows the bounded rules, not a generic cancel.
- A repaired machine or free operator lets a still-in-TTL order resume as documented.
- Night recap entries announce every auto-cancel and bump.
- The student learns that waiting has a cost and a limit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Paused/overdue status and counters in view | partial | partial | partial | `carryoverObservation` publishes `pausedDays`, `machineHoldRemainingDays`, `overdueDays`, `overdueBumps`, `bumpCap`, `autoCancelDays`, `windowOpen` (`observe.ts:3056-3071,3130-3165`); it is projected into `desks.carryover` (`observation.ts:635`) and flattened under "Year boundary" in Finance (`finance-desk.tsx:808-835`) |
| TTL bar / "3 of 7 days" | no | no | no | No component reads `pausedDays` against `autoCancelDays`; the carryover rows are unlabelled key-value lines |
| Bounded TTL cancel | yes (engine) | yes (engine) | yes (engine) | `AUTO_CANCEL_PAUSED_DAYS = 21` and `isPastAutoCancelThreshold` (`carry-over.ts:96-106`); Night cancel at `scheduler/index.ts:2280-2294` |
| Bounded bump with cap shown | partial | partial | partial | `OVERDUE_BUMP_CAP = 7` (`carry-over.ts:123`); bump loop (`scheduler/index.ts:2323-2363`); `overdueBumps`/`bumpCap` are on the wire but only as finance rows |
| Overdue horizon with receipt | partial | partial | partial | `OVERDUE_AUTO_CANCEL_DAYS = 21` and `overdueCancelDue` (`carry-over.ts:114,564-572`); auto-cancel notice (`scheduler/index.ts:2337-2347`); notices are not rendered in the dashboard |
| Ruleful resume | partial | yes | partial | `autoResumeDecision` (`carry-over.ts:665-730`), `get_work_order_resume` (`registry/scheduler.ts:1161-1230`), `resume_work_order` (`:1297`), `get_night_resume_plan` (`:1466-1520`) are specialist tools |
| Rescue actions (repair, assign, resume, cancel) | partial | partial | partial | Machine resume plan shows the next step per order (`machine-dossier.ts:543-585`, `equipment-desk.tsx:450`); no rail, and no inline rescue on a card |
| Night recap of bumps and cancels | no | no | no | `day-recap-dialog.tsx:20-50` summarises only cash/inbox/alerts/deadlines; notices are not in `TurnContext` |
| Receipt after auto-cancel | no | no | no | The notice text exists (`scheduler/index.ts:2288-2294`) but no surface shows it; journal has no notices tab (`journal-panel.tsx:30-125`) |
| Empty state | no | no | no | No rail exists to be empty |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- The counters live in the wrong room: `desks.carryover` is rendered by the Finance desk under the heading "Year boundary" (`finance-desk.tsx:808-835`), which misdescribes work-order pauses as a financial opening balance.
- There is no Paused/Overdue rail in Work Orders. The only order surface is the per-machine booking board (`equipment-desk.tsx:1145-1160`) and its resume rows (`machine-dossier.ts:543-585`).
- `overdueBumps` and `bumpCap` are published (`observe.ts:3061-3065`) but no UI compares them or says "cap reached".
- The TTL bound is never shown as a countdown; the player cannot see that a paused order is 3 days from cancellation.
- Auto-cancel and bump notices are written to `state.notices` (`scheduler/index.ts:2288-2294,2349-2363`) but `TurnContext` exposes no notices and the journal has no notices tab (`journal-panel.tsx:30-125`), so the recap requirement is unmet.
- `get_work_order_resume`, `set_resume_conditions` and `get_night_resume_plan` are specialist tools (`action-catalog.ts:1250-1265`), reachable only through "More chores" (`GameScreen.tsx:865-880`).
- No receipt preserves partial work and costs after an auto-cancel; the cancelled order's record is only in the raw journal turn text.

## Proposed UX

- **Paused/Overdue rail (Work Orders):** a horizontal strip of cards above the order list, sorted by days-to-bound. Each card shows the order id, operation and field, a status word ("Paused", "Overdue"), and the reason ("seeder broken", "no operator").
- **Paused card:** "Paused 3 of 21 days" with a slim TTL bar, "Cancels in 18 days" only when the engine publishes the remaining days, and buttons Repair / Assign / Resume / Cancel.
- **Overdue card:** "Overdue 2 days - priority 5 + 1 (max +7)" with the next bump preview and "Cancels after 21 overdue days"; the chip stops incrementing at the cap and says "cap reached".
- **Rescue preview:** before confirm, "Repair seeder: $340 - the order can resume today" or "Assign Maya: 3 h - the order resumes this phase", beside "Let it cancel: partial work 2.4 acres is booked and journaled".
- **Cancel receipt:** "Cancelled #31 after 21 paused days. Partial work and costs are in the journal." with a link to the order record.
- **Night recap section:** under the day recap, one line per auto decision: "Priority bumped +1 for #44 (cap reached)" and "Auto-cancelled #31 after 21 paused days".
- **Bounded honesty:** when a counter is unavailable, show "paused since day 12" instead of a guessed countdown.
- **Empty state:** "No paused or overdue work. The rail is clear."
- Primary flow: notice the rail -> open a card -> read reason and counters -> choose a rescue or release -> confirm with cost and resulting status -> see the card update or the recap entry.

## Data and server needs

- Move the work-order `carryover` observation out of the generic Finance record and into a typed `PausedWorkView` in `TurnContext` (`observe.ts:3056-3071`, `observation.ts:635`), keeping the existing fields.
- Add `remainingPausedDays` and `remainingOverdueDays` derived in the engine (not UI subtraction) from `AUTO_CANCEL_PAUSED_DAYS` and `OVERDUE_AUTO_CANCEL_DAYS` (`carry-over.ts:96-114`).
- Expose the last bump and next bump decision from the Night loop (`scheduler/index.ts:2323-2363`), with the cap.
- Type `workOrders` as a `WorkOrderView` (`protocol.ts:1201`) so the card can read `status`, `pausedReason`, `pausedDay`, `machineId`, `operatorId` and `progressPct`.
- Add a `NightRecapView` from `DayResultObservation` (`observe.ts:2864-2876`) covering notices, paused/failed/cancelled orders and postings; the `yesterday` block is already built but unused by the client.
- Keep the TTL comparator, bump cap and cancel horizon engine-owned (`carry-over.ts`); the UI displays them and never computes a cancellation date.
- Repair and operator assignment stay other systems (`repair_machine`, `delegate_work_order`); the card only shows their result.

## Accessibility

- Paused, overdue and bumped are icon plus text; the TTL bar has a text equivalent ("3 of 21 days").
- Day counts and priorities use tabular figures with units.
- The rail is keyboard-navigable and each card announces status, counter and next action.
- Reduced motion: counters update as text; no ticking animation.
- Sound is opt-in: one soft warning at one day left and a calm receipt tone on auto-cancel.

## Player mental model and learnability

- **Prerequisites:** the student knows a broken machine or missing crew stops work.
- **Likely misconception:** "Paused work waits forever" or "Overdue work eventually jumps to the front." The TTL counter and the bump cap correct both.
- **First success:** repairing a machine and resuming a job before its TTL.
- **Teaching order:** pause reason -> TTL counter -> repair/resume -> overdue bump -> cap -> auto-cancel receipt.
- **Safe practice:** Practice mode; a cancelled job's record stays readable and the field can be replanned.

## Usability risks

- **The TTL is invisible until it fires** - prevention: the counter is on the card from the first paused day; recovery: the recap explains the cancel and the journal keeps the record.
- **The bump is unbounded in the player's mind** - prevention: the chip shows "5 + 1 (max +7)" and the recap says "cap reached"; recovery: the priority history is inspectable.
- **A generic cancel bypasses the rules** - prevention: player cancel and auto-cancel are visually distinct and both receipted; recovery: the history attributes each.
- **Trust risk - the countdown is UI arithmetic** - prevention: counters come from engine days (`pausedDays`, `overdueDays`); recovery: an unavailable counter shows the pause day only.

## Emotional experience and pacing

- **Before:** mild pressure - a clock is running.
- **During:** agency while weighing repair against release.
- **After:** relief on a rescue; acceptance on a fair cancel.
- **Peak and ending:** the peak is the last-day rescue; the ending is a clear rail. Remove guilt from letting a low-value job go.

## Juice and feedback moments

- **One day left** (level 1): the TTL chip turns urgent with a text warning; reduced motion: static warning; sound: one soft tick, opt-in.
- **Priority bump** (level 1): the chip increments once and stops at the cap; reduced motion: instant value; sound: none.
- **Rescue** (level 2): the pause reason clears and the job returns to the queue; reduced motion: instant return; sound: a short relief chime, opt-in.

## Open questions

- Should the player be able to extend a TTL, and what would that teach about deadlines?
- Is the bump cap best shown as a number or as a "no more push" message?
- Should auto-cancel keep partial work on the field?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A paused order cancels at its TTL bound and not before.
- [ ] The nightly priority bump never exceeds its cap, and the cap is visible.
- [ ] An overdue order cancels at its horizon with a receipt.
- [ ] A still-in-TTL order resumes after repair or assignment.
- [ ] Counters and bumps come from the engine or show an honest unavailable state.

## Core dependencies (out of scope)

- The engine owns the paused TTL, the bump cap, the overdue horizon and the auto decision (`scheduler/carry-over.ts`); the UI displays them.
- Night-pass scheduling of bumps and cancels is engine behaviour (`scheduler/index.ts`); the recap attributes it.
- Repair and operator assignment are other systems (`repair_machine`, `delegate_work_order`); the card only shows their result.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - The counters live in the wrong room: `desks.carryover` is rendered by the Finance desk under the heading "Year boundary" (`finance-desk.tsx:808-835`), which misdescribes work-order pauses as a financial opening balance.
  - There is no Paused/Overdue rail in Work Orders. The only order surface is the per-machine booking board (`equipment-desk.tsx:1145-1160`) and its resume rows (`machine-dossier.ts:543-585`).
  - `overdueBumps` and `bumpCap` are published (`observe.ts:3061-3065`) but no UI compares them or says "cap reached".
  - The TTL bound is never shown as a countdown; the player cannot see that a paused order is 3 days from cancellation.
  - Auto-cancel and bump notices are written to `state.notices` (`scheduler/index.ts:2288-2294,2349-2363`) but `TurnContext` exposes no notices and the journal has no notices tab (`journal-panel.tsx:30-125`), so the recap requirement is unmet.
  - `get_work_order_resume`, `set_resume_conditions` and `get_night_resume_plan` are specialist tools (`action-catalog.ts:1250-1265`), reachable only through "More chores" (`GameScreen.tsx:865-880`).
  - No receipt preserves partial work and costs after an auto-cancel; the cancelled order's record is only in the raw journal turn text.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
