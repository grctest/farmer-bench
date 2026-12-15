# Carryover and resume - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/07-carryover-resume-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the paused/overdue rail shows a reason, a TTL bar, bumps, a resume window and a machine hold from the engine projection, but there is no condition picker, no history, no resume or cancel preview on the card, and no attribution of automatic decisions in the morning recap.

## What the prompt asks for

- Visible pauses: every paused order shows why it paused, what would resume it and how long it has waited.
- Persistent conditions: a player-set resume condition is recorded and can be read back later.
- Real gating: auto-resume only when the condition is genuinely met and the day bounds allow.
- Bounded holds and overdue: the machine hold is honoured before resume; an overdue order cancels only at its day bound, with a receipt.
- No bypass: no generic cancel or night pass silently skips the resume decision.
- A Paused rail with cards, a condition chip, days paused, a machine-hold chip and an overdue countdown.
- A Night recap that carries every auto-resume or auto-cancel with its reason.
- Resume and cancel previews, in-card receipts and an honest "not available" for unknown counters.
- Learning: pausing is a decision with a clock, not a forgotten switch.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Paused rail with reason and counters | partial | partial | no | `work-orders-desk.tsx:384-456` reading `pausedOrderRows` at `:26-57` |
| Pause reason | yes | yes | no | Raw engine string in the row, `work-orders-desk.tsx:137-139`; kinds published by `carry-over.ts:275-333` |
| Days paused | partial | partial | no | Shown only through the TTL bar, `work-orders-desk.tsx:428-444`; missing value defaults to 0 at `:36-41` |
| Resume condition set / read / clear | no | partial | no | Generic `set_resume_conditions` form only, `registry/scheduler.ts:1249-1300`; no card chip or readback |
| Machine hold chip | partial | partial | no | Text only when positive, `work-orders-desk.tsx:445-450` |
| Overdue countdown | partial | partial | no | Overdue badge and bump count, `work-orders-desk.tsx:405-415`; auto-cancel bar at `:428-444` |
| Resume window | yes | yes | no | "resume window open/closed", `work-orders-desk.tsx:416-426` |
| Resume / cancel from the card | no | partial | no | Generic tool forms `resume_work_order` (`registry/scheduler.ts:1311`) and `cancel_work_order` (`:500`) |
| Resume / cancel preview | no | partial | no | The generic action dialog previews if the tool accepts a dry run, `action-dialog.tsx:421-539` |
| In-card receipt | no | no | no | No card-level receipt; the journal is global |
| Night recap of auto decisions | no | no | no | Paused list only, `day-recap-dialog.tsx:206-217`; `cancelledWorkOrders` exists at `protocol.ts:3828-3833` but is not rendered |
| Per-order history | no | no | no | No history surface; only the global journal |
| Empty state | no | no | no | The rail simply disappears when empty, `work-orders-desk.tsx:384` |

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

## Gaps

- **The rail is read-only.** A paused row cannot be resumed, cancelled, re-prioritized or given a condition in place (`work-orders-desk.tsx:384-456`); every verb is a generic specialist form elsewhere.
- **A missing counter reads as zero.** `pausedDays`, `overdueDays` and `overdueBumps` default to 0 when the projection omits them (`work-orders-desk.tsx:36-41`), which is exactly the "0 days left" lie the prompt forbids.
- **The condition is invisible.** The engine owns a closed condition set (`carry-over.ts:131-158`) with parse, set and clear helpers (`:160-226`), but no card shows the recorded condition or its current state.
- **A hold can be invisible.** The machine-hold line renders only when the remainder is positive (`work-orders-desk.tsx:445-450`); "held 0 more days" and "no machine held" are indistinguishable from a missing field.
- **No preview of the deal.** Nothing restates the crew, machine and cost that a resume would re-bind, or the partial work and days a cancel would release.
- **Auto decisions are not attributed.** The recap lists paused orders but never says "auto-resumed #31 - condition met" or "auto-cancelled #44 - overdue 7 days", even though the engine makes exactly those decisions (`carry-over.ts:665-783`) and the cancelled list is on the wire (`protocol.ts:3828-3833`).
- **No history.** Condition changes, bumps and auto decisions are only in the global journal; the card cannot answer "who moved this job?".
- **No empty state.** An empty rail teaches nothing; the prompt wants "Orders pause here when a machine breaks or a crew is missing."

## Proposed UX

- **Paused card.** Id and field, pause reason in plain words ("seeder broke down"), condition chip ("resume when soil temp >= 12 C" or "no condition - waiting for you"), "Paused 3 days", "Machine held 2 more days", "Auto-cancels in 4 days" and a bump chip only when bumps exist.
- **Card actions.** "Resume", "Resume when...", "Clear condition", "Cancel" and "History". Each opens a small sheet, not a new desk.
- **Condition picker.** A native listbox of the engine's supported conditions (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`, `lightning_clear`, `carry-over.ts:131-158`), each in plain language with its unit, and "No condition - wait for me" as the default. The saved chip reads the condition back verbatim.
- **Resume preview.** "Resume now re-binds crew 2 and seeder 1. Cost 1,200 c. Queue position #3 is kept." versus "Wait: the condition is met in an estimated 2 days; the hold ends tomorrow." The estimate is labelled as an estimate.
- **Cancel preview.** "Cancel releases the machine and crew. 4.2 acres of work and 3,400 c are not recovered." with the engine's sunk-cost value.
- **Receipt.** The sheet ends with the outcome: order id, what was re-bound or released, the cost, the queue position and "Back to the rail".
- **Night recap.** A "Carryover" section: one line per auto decision with the rule, the day, the pass that made it and a link to the order. A quiet night says "No carryover decisions."
- **History.** A short ordered list on the card: paused day and reason, condition set/cleared, bump, auto decision, resume or cancel, each with who did it (player, night pass, engine).

## Data and server needs

- The carry-over desk already publishes `id`, `status`, `pausedDays`, `overdueDays`, `overdueBumps`, `bumpCap`, `autoCancelDays`, `machineHoldRemainingDays` and `windowOpen` (`work-orders-desk.tsx:13-23`); add `resumeConditions`, `conditionMet`, `pauseKind`, `heldMachineId`, `heldCrewId`, `queuePosition` and `sunkCostCents`.
- Distinguish "absent" from "zero" in the projection, so the card can show "not available" instead of 0 days.
- Expose the auto-decision record for the last night (action, code, reason, day, pass name, order id) beside `cancelledWorkOrders` (`protocol.ts:3828-3833`) and `pausedWorkOrders` (`:3834-3839`).
- Add a bounded per-order history to the work-order view, capped like other desk slices.
- Keep raw order ids and engine condition keys in the details disclosure; the wire can carry the keys, the card shows the plain sentence.

## Accessibility

- Pause, hold and overdue are icon plus text; countdowns stay readable without colour.
- Day counters use tabular figures with units ("3 days", "day 12"), and an unknown counter says "paused since day 12".
- The condition picker is a keyboard listbox with the current condition announced; the chip is a button with an accessible name.
- The card sheet traps focus, Escape closes it and returns focus to the same card, and the receipt is announced with `aria-live`.
- Reduced motion: countdowns update as text and the card leaves the rail without sliding.
- Sound is opt-in: a soft return chime on resume and a low, calm tone on auto-cancel.
- At 360 px the card wraps its chips instead of overflowing, and every chip and action is a 44 px target.

## Player mental model and learnability

- **Prerequisites:** the student knows a job can be interrupted by a broken machine or a missing crew.
- **Likely misconception:** "Paused means gone" or "Resume is instant." The card shows the held place, the held machine and the clock.
- **First success:** setting a condition and watching the order resume when it is met, with the recap naming the rule.
- **Teaching order:** pause reason -> days paused -> condition -> resume preview -> auto decision in the night recap -> history.
- **Safe practice:** Practice mode; conditions can be cleared and a cancelled order's record stays readable.

## Usability risks

- **A paused order quietly disappears** - prevention: the rail always lists it with its clock; recovery: the recap and history show where it went.
- **Resume ignores the hold** - prevention: the resume button carries the hold reason and remaining days; recovery: the machine card shows the remaining hold.
- **Trust risk - the countdown is UI arithmetic** - prevention: counters come from engine days; recovery: when missing, the card shows the pause day only and says so.
- **A generic cancel bypasses the decision** - prevention: cancel shows its consequence and the auto path is logged; recovery: history distinguishes player cancel from auto cancel.
- **A missing counter reads as zero days** - prevention: an unpublished count shows "paused since day 12", never "0 days left"; recovery: history lists the real days.

## Emotional experience and pacing

- **Before:** mild worry - something stopped.
- **During:** reassurance while reading the reason and the clock; the player feels in control of the decision.
- **After:** relief on a clean resume; acceptance on an announced cancel.
- **Peak and ending:** the peak is the condition being met and the job returning; the ending is a quiet rail. Remove the feeling that paused work is punished unpredictably.

## Juice and feedback moments

- **Order pauses** (level 1): the card moves to the rail with its reason chip; reduced motion: instant move; sound: a soft pause note, opt-in.
- **Condition met** (level 2): the chip flips to "met" and the resume button lights; reduced motion: static chip change; sound: a two-note ready cue, opt-in.
- **Auto-cancel** (level 2): a calm receipt rather than a punishment flash; reduced motion: static receipt; sound: one low tone, opt-in.

## Open questions

- Should the player extend a hold or an overdue bound, or only resume sooner?
- Which resume conditions are worth teaching first, and in what order?
- Should auto-cancel keep the partial work on the field, or only in the record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A resume condition can be set, read back and cleared from the paused card.
- [ ] Auto-resume happens only when the condition is met and the day bounds allow; the recap names the rule and the pass.
- [ ] The machine hold is honoured before resume, and the overdue bound is honoured before cancel, with a receipt.
- [ ] No generic cancel or night pass skips the resume decision without an announced reason.
- [ ] Day counters come from the engine or show an honest unavailable state; a missing counter never renders as 0.
- [ ] No raw order id, tool name or JSON appears on a player surface; the order reads by field and reason, with its id only in the details disclosure.
- [ ] Resume and cancel each show the deal first (re-bound crew and machine, cost, days released) and end in a receipt inside the card.
- [ ] A test names the auto-decision announcement: an auto-resume or auto-cancel always appears in the night recap attributed to the pass that did it.

## Core dependencies (out of scope)

- The engine owns resume conditions, the auto decision and the hold/overdue bounds; the UI displays them and never decides on its own.
- Night passes and generic cancel paths are engine behaviour; the UI can only report and attribute them.
- Work-order state lives in the engine's run state; the rail is a view of it.
