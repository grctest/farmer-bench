# Paused TTL and overdue bump - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/13-paused-ttl-overdue-bump-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Paused / overdue rail now shows a fair clock: a TTL bar with "auto-cancels in Nd", an overdue badge, "bumps 1/2" against a cap, a machine-hold note and a resume-window chip (`src/_astro/src/components/game/work-orders-desk.tsx:382-454`). Two honesty problems sit inside that strength: the remaining-days figure is client arithmetic (`autoCancelDays - pausedDays`, `:389-392`) rather than an engine day count, and missing counters default to `0` (`:36-41`). There are no Repair, Assign, Resume or Cancel controls on the card, no rescue cost preview, and the Night recap lists paused orders but never announces a priority bump or an auto-cancel with a receipt (`src/_astro/src/components/game/day-recap-dialog.tsx:207-218`).

## What the prompt asks for

- Paused and overdue status, days used and days left visible before acting.
- A paused order cancels at its TTL bound and not before.
- An overdue order's nightly priority rise is capped.
- An overdue order cancels at its horizon with a receipt.
- The resume decision follows bounded rules, not a generic cancel.
- A repaired machine or a free operator lets a still-in-TTL order resume as documented.
- A Paused/Overdue rail with "Paused 3 of 7 days", "Priority +1 of +2", overdue badge and repair/resume actions.
- A priority chip showing base, bump and cap, with the next bump preview.
- Night recap entries for a bump and an auto-cancel, attributed to the pass.
- Repair and Assign pickers from the farm's broken machines and eligible operators, both previewing cost.
- Honest unavailable counters ("paused since day 12") instead of guessed or zero days.
- Keyboard rail, tabular figures, 44 px targets and no horizontal overflow at 360 px.

## Current UX support

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Paused/Overdue rail | yes | partial | no | `work-orders-desk.tsx:382-454`; `pausedOrderRows` `:27-57` |
| TTL counter on the card | partial | partial | no | Progress bar + "auto-cancels in Nd", `:426-442` |
| TTL remaining from engine days | no | no | no | UI arithmetic `autoCancelDays - pausedDays`, `:389-392` |
| Overdue badge | yes | partial | no | "overdue Nd", `:403-407` |
| Priority bump and cap | partial | partial | no | "bumps N/M", `:408-413`; no base priority or next-bump preview |
| Machine hold note | partial | partial | no | `:443-448` |
| Resume window state | partial | partial | no | `:414-424` |
| Honest unavailable counter | partial | partial | no | "Auto-cancel window not published", `:426-430`; no "paused since day" fallback |
| Missing counters not read as zero | no | no | no | `0` defaults at `:36-41` |
| Repair action on card | no | no | no | Rail is read-only; only generic catalog buttons `:478-492` |
| Assign operator on card | no | no | no | Crew shortcuts, `workforce-panel.tsx:15-28`; no assign verb |
| Resume / cancel with preview and receipt | no | no | no | Generic dialog, `action-dialog.tsx:492-560` |
| Night recap bump / auto-cancel receipt | no | no | no | Paused orders only, `day-recap-dialog.tsx:207-218` |
| Priority history / inspectable bump | no | no | no | No history surface; `integrity-plan.ts:535-550` is operator-only |

## Gaps

- **The remaining-day count is UI arithmetic.** `remaining` is computed as `autoCancelDays - pausedDays` (`work-orders-desk.tsx:389-392`) and rendered as "auto-cancels in Nd" (`:438-440`). The prompt explicitly requires counters from engine days; a client subtraction can disagree with the scheduler's own bound.
- **Missing counters become zero.** `pausedDays`, `overdueDays` and `overdueBumps` are assigned `0` when the field is absent (`:36-41`), so an unknown wait reads as a fresh job and an unknown bump reads as "no bump".
- **No rescue controls.** The rail ends at chips and a bar (`:382-454`); Repair, Assign, Resume and Cancel live nowhere on the card. The available catalog buttons (`:478-492`) are generic, with no cost picker from broken machines or eligible operators.
- **The priority chip lacks base and next bump.** The rail shows "bumps 1/2" (`:408-413`) but not "5 + 1 (max +2)" and no preview of the next nightly rise. There is no "cap reached" announcement when the bump stops.
- **Auto decisions are not receipted.** Night close lists paused orders with status and reason (`day-recap-dialog.tsx:207-218`) but never says "priority bumped +1" or "auto-cancelled after 7 paused days", and never names the pass. `NightCloseView` does publish `cancelledWorkOrders` (`protocol.ts:4304-4309`), but the renderer ignores it.
- **No "paused since day" fallback.** When `autoCancelDays` is absent the card says "Auto-cancel window not published" (`work-orders-desk.tsx:426-430`), losing `WorkOrderView.pausedDay` (`protocol.ts:4634`), which is already available.
- **No honest consequence for a one-day-left state.** There is no urgency chip with a text warning; the bar simply fills.
- **Raw ids on the rail and in the recap.** Order ids are monospace in both surfaces (`work-orders-desk.tsx:399-401`, `day-recap-dialog.tsx:187-190`, `:211-216`).

## Proposed UX

- **Completed TTL card.** Show "Paused 3 of 7 days - seeder broken" with a TTL bar whose `aria-valuetext` is "3 of 7 days"; prefer an engine-published remaining-days field over the current subtraction. When it is absent, show "paused since day 12" from `pausedDay`. A one-day-left state turns urgent with a text warning, not a red flash.
- **Priority chip.** Render "base 5 + 1 (max +2)", the current bump and the next bump preview. When the bump reaches its cap, the chip reads "cap reached - waiting won't push it further". A missing bump reads "bump not available", never just the base number.
- **Rescue controls on the card.** "Repair" opens a picker of the farm's broken machines/parts; "Assign" opens a picker of eligible operators with availability; both preview cost and the resulting status in the action dialog's preview stage (`action-dialog.tsx:506-560`), then end in a receipt inside the card. "Resume" and "Cancel" each show crew, cost and partial-work consequence first. A resume disabled by a blocker reads "machine still broken" or "no operator", inline with the fixing action.
- **Night recap receipts.** Extend `NightCloseSection` (`day-recap-dialog.tsx:142-247`) with "Priority bumped +1 for order 44 - cap reached" and "Auto-cancelled order 31 after 7 paused days - partial work and costs in the journal", each attributed to the pass and carrying its day. Render `nightClose.cancelledWorkOrders` (`protocol.ts:4304-4309`).
- **History drawer.** A disclosure lists pause, bump, hold change and auto decision with days, so player cancel and auto cancel are visibly distinct.
- **Empty state and modes.** "No paused or overdue work. The rail is clear." Manual keeps the carry-over tool form with day counters; the AI cockpit shows the paused reason, counters, last bump and next auto decision beside the call. No new desk.

## Data and server needs

- Publish TTL remaining days, overdue horizon, base priority, current bump, bump cap and next bump from the engine on the paused-order projection (`work-orders-desk.tsx:14-24` is the current read shape). Remove the client subtraction at `:389-392`.
- Stop defaulting missing counters to `0` (`:36-41`); omit them so the UI can say "not available" or "paused since day {pausedDay}" from `protocol.ts:4634`.
- Publish auto decisions from the night pass (bump, cancel, pass name, day, reason) so the recap can attribute them; wire `cancelledWorkOrders` into the renderer.
- Expose eligible operator and broken-machine pickers through the action catalog so Repair/Assign can be entity-based rather than typed ids.
- Redaction: order ids in a details disclosure; the card reads by field and reason. Keep engine codes off the primary copy.

## Accessibility

- Paused, overdue and bumped are icon plus text; the TTL bar has a text equivalent ("3 of 7 days") and priorities use tabular figures with units.
- The rail is a list: Tab moves card to card, Enter opens a card, Repair/Assign/Resume/Cancel are reachable in order, Escape closes and returns focus to the same card.
- Reduced motion: counters update as text with no ticking animation. Sound is opt-in: a soft warning at one day left and a calm receipt tone on auto-cancel.
- At 360 px the TTL bar, priority chip and overdue horizon stack under the card title with no horizontal overflow and 44 px actions. Axe must be clean with a card open.

## Player mental model and learnability

- **Prerequisites:** the student knows a broken machine or missing crew stops work.
- **Likely misconception:** "Paused work waits forever" or "Overdue work eventually jumps to the front." The TTL bar and the bump cap correct both; today the cap is shown as a ratio but its meaning is not taught.
- **First success:** repairing a machine and resuming a job before its TTL.
- **Teaching order:** pause reason -> TTL counter -> repair/resume -> overdue bump -> cap -> auto-cancel receipt.
- **Safe practice:** Practice mode; a cancelled job's record stays and the field can be replanned.

## Usability risks

- **The TTL is invisible until it fires** - prevention: the counter is on the card from the first paused day; recovery: the recap explains the cancel and the journal keeps the record. The counter exists today but is client-computed.
- **The bump is unbounded** - prevention: the chip shows the cap and the recap says "cap reached"; recovery: the priority history is inspectable.
- **A generic cancel bypasses the rules** - prevention: player cancel and auto-cancel are visually distinct; recovery: the history attributes each.
- **Trust risk - the countdown is UI arithmetic** - prevention: counters come from engine days; recovery: if unavailable, show the pause day only. Current code does the opposite at `work-orders-desk.tsx:389-392`.
- **Resume is disabled with no visible reason** - prevention: the button names the blocker inline with repair and assign; recovery: fixing the blocker re-enables it.
- **A missing bump reads as no bump** - prevention: "bump not available" beside the base priority; recovery: the priority history lists what was applied.

## Emotional experience and pacing

- **Before:** mild pressure - a clock is running.
- **During:** agency while weighing repair versus release; currently the rail offers no agency, only a clock.
- **After:** relief on a rescue; acceptance on a fair cancel.
- **Peak and ending:** the peak is the last-day rescue; the ending is a clear rail. Remove guilt from letting a low-value job go.
- The current surface delivers the pressure without the agency, so the loop cannot close emotionally.

## Juice and feedback moments

- **One day left** (level 1): the TTL chip turns urgent with a text warning; reduced motion: static warning; sound: one soft tick, opt-in.
- **Priority bump** (level 1): the chip increments once and stops at the cap; reduced motion: instant value; sound: none.
- **Rescue** (level 2): the pause reason clears and the job returns to the queue; reduced motion: instant return; sound: a short relief chime, opt-in.
- Auto decisions get a calm receipt, never a punishment flash; decision surfaces stay at level 1.

## Open questions

- Should the player be able to extend a TTL, and what would that teach about deadlines?
- Is the bump cap best shown as a number ("+2 max") or as "no more push"?
- Should auto-cancel keep partial work on the field, or only in the record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A paused order cancels at its TTL bound and not one day before.
- [ ] The nightly priority bump never exceeds its cap.
- [ ] An overdue order cancels at its horizon with a receipt.
- [ ] A still-in-TTL order resumes after repair or assignment.
- [ ] Counters and bumps come from the engine or show an honest unavailable state, never a client subtraction or `0` default.
- [ ] No raw order id, tool name or JSON appears on a player surface; ids live in the details disclosure.
- [ ] The TTL bar, priority chip and bump cap have unit-labelled text equivalents ("3 of 7 days", "5 + 1 (max +2)").
- [ ] Repair, assign, resume and cancel each preview cost and status change and end in a receipt; auto decisions are receipted in the Night recap.
- [ ] A test names the bound behaviour: the bump stops at its cap and a paused order cancels at its TTL, not one day before.
- [ ] At 360 px the rail has no horizontal overflow and actions meet 44 px targets.

## Core dependencies (out of scope)

- The engine owns the paused TTL, bump cap, overdue horizon and auto decision (`src/farmbench/engine/scheduler`); the UI displays them.
- Night-pass scheduling of bumps and cancels is engine behaviour; the recap attributes it.
- Repair and operator assignment belong to the machine and labour systems; the card can only show their result.
- Engine-published remaining days are needed to remove the client arithmetic at `work-orders-desk.tsx:389-392`; this is a projection seam, not a UI invention.
