# Worker illness and reassignment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/04-worker-illness-reassignment-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk shows ill hands with a status chip, coverage gaps and reassignment hints, and the raw assignment pickers group and disable unavailable workers, but the return day is never published, the guided chore wizard still lets a sick hand be picked, and there is no reassignment preview, absence record or recovery notice.

## What the prompt asks for

- The illness is fair: for a fixed seed, onset and return are deterministic and replay the same way.
- The absence is bounded and remembered: the hand is unavailable for a stated, persisted number of days and returns on the day the game said.
- Assigning work to the ill hand is refused without changing the order, and the refusal names who is unavailable and until when.
- Reassignment moves the order to another qualified hand as one transaction: no duplicate completion, no lost progress, no double wage.
- The Night pass clears an expired absence and the hand returns with status and notice updated.
- Notices, worker status and the state summary agree across the illness and recovery ticks.
- A sick hand stays visible in lists, disabled with the reason and return day, never simply missing.
- The reassign preview shows carried-over progress, wage before/after with its pay period, and the new finish day before the confirm.

## Current UX support

Legend: yes = the mode has a player-facing surface with the evidence behind it; partial = some of it exists; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Roster status chip for ill hands | yes | partial | no | `people-desk.tsx:304-317`, `:1470-1519`; `crew-plan.ts:630-668` |
| Absence bounded with return day | no | no | no | Observation publishes only `ill: true` (`src/farmbench/engine/observe.ts:4506`); duration is engine-side (`labor-system.ts:323-353`) |
| Assign to ill hand refused, order unchanged | partial | partial | no | Picker disables unavailable (`entity-options.ts:72-92`, `:115`); the chore wizard does not (`worker-task-wizard.tsx:164-232`) |
| Reassignment as one transaction | partial | partial | no | `delegate_work_order` exists (`src/farmbench/tools/registry/delegation.ts:276-338`); no preview of progress/wage |
| Recovery notice and status restore | no | no | no | No recovery notice surface; the Night clears illness (`labor-system.ts:735-760`) |
| Consistent status, history and notices | partial | partial | partial | Coverage gaps and hints read records (`crew-plan.ts:616-668`); days remaining is not projected |
| Sick hands stay listed and disabled | partial | partial | no | Grouped select keeps them visible (`entity-options.ts:32-38`, `:107-116`); People roster shows an Ill badge |
| Order picker by plain-word summary | partial | partial | no | `workOrderId` options use `${label} (${id})` from `optionsFrom` (`entity-options.ts:178-182`, `:141-157`) |
| Wage delta with pay period | partial | partial | no | Payroll board and `taskWageEstimate` in `worker-task-wizard.tsx:62-63`; no reassignment delta |
| Reassign receipt in dialog | no | partial | no | Generic receipt stage only (`action-dialog.tsx:883-980`) |

## Gaps

- The return day is never on the wire. The engine stores `illness.daysRemaining` (`src/farmbench/engine/labor.ts:96-97`) but the observation publishes only `ill: true` (`observe.ts:4506`), so `illnessDetail` in `crew-plan.ts:616-621` always falls back to "illness recorded" and the worker picker reason is just "ill" (`entity-options.ts:81-92`).
- Two surfaces disagree about sick workers. The generic assignment form disables them via `workerOptions` (`entity-options.ts:115`), while the guided `WorkerTaskWizard` lists them as ordinary buttons with a red flag (`worker-task-wizard.tsx:174-231`) and defaults to `workers[0]` (`:49`), which can be the ill hand.
- There is no absence record card. Nothing shows onset, duration, expected return or the seeded-roll source; the People desk shows only an aggregate "Injured / ill" count (`people-desk.tsx:1519`).
- Reassignment has no preview. `delegate_work_order` opens the generic action dialog with order, worker and manager fields; there is no carried-over progress, no wage before/after, no new finish day and no "nothing is duplicated" statement.
- The reassignment hints cover tasks, not work orders. `absenceHints(roster, taskQueue(context.records))` (`people-desk.tsx:1432`) lists task records; paused work orders live in a separate rail (`work-orders-desk.tsx:384`).
- No recovery notice exists. The Night clears the illness, but no journal entry or card says "Jordan is back".
- Work order rows print raw ids (`work-orders-desk.tsx:116-120`, `:307-310`), contrary to the prompt's "no order id on the roster or drawer".
- The People desk's reassignment hint shows the raw task id in monospace (`people-desk.tsx:1870`) and offers no one-click reassign.

## Proposed UX

Keep the People desk as the home, with one "Crew cover" panel and one reassignment dialog; do not add a new desk.

- **Crew roster:** each hand keeps its row with a status chip (available, sick until day N, recovering, off shift) as icon + text + colour, the skills, and today's orders. A sick hand stays in place, dimmed, with "sick until day 22 - in 3 days" under the name and a "cover their work" link.
- **Crew cover panel:** replaces the raw hints list. One row per affected order or task: the hand, the reason, the order in plain words, and a "Reassign" button that opens the dialog. An order with no qualified free hand shows the soonest availability and the "wait or hire" choice.
- **Reassignment dialog:** stage 1 shows the order summary and current hand; stage 2 the qualified free hands sorted by fit, each with skill, fatigue, wage and hours; stage 3 the deal block - remaining work that carries over, wage before -> after with the pay period, and the day the order will now finish - followed by the confirm. The receipt repeats the figures and links to the order history showing one completion.
- **Refusal card:** "Jordan is sick until day 22. The order was not changed. Pick another hand or wait." with both choices as buttons; the order keeps its state and progress.
- **Absence record:** a small drawer on the roster: onset, duration, expected return, and the source ("a seeded Night roll") in words; an unpublished duration reads "return day not yet known", never "0 days".
- **Recovery notice:** "Jordan is back. Availability restored on day 22." in the journal and the day recap, linking to the roster.
- **Empty state:** "Everyone is healthy today. Absences will appear here with their return day."

## Data and server needs

- Publish the illness record on the worker projection: days remaining, expected return day and the onset day; the engine already holds `WorkerIllnessState` (`labor.ts:96-97`).
- Publish a recovery event or notice with the worker's name and the day, so the UI can show it once.
- Add the availability verdict to the assignment refusal payload (worker, reason, return day), matching what `workerOptions` derives client-side.
- Project order carry-over fields (progress, remaining hours, assigned hand, wage) for the reassignment preview; `WorkOrderView` already carries progress and operator, and `delegate_work_order` returns order/worker ids.
- Expose the wage line and pay period for both hands so the delta can be shown as a single line rather than two guesses.
- Keep the seeded roll server-side: the UI shows the outcome and the source, never the draw.

## Accessibility

- Keyboard path through the roster and the reassignment dialog; focus returns to the order row after a refusal.
- Status is icon + text + colour: available, sick, recovering - never a red dot alone.
- The return day is both a date and a relative count ("day 22 - in 3 days").
- Reduced motion: no shake on refusal; the card settles once.
- Wage numbers in tabular figures with the pay period named.
- The drawer opens focused on the order summary, arrow keys move through the grouped worker list (disabled sick hands are still announced with their return day), Enter confirms, Escape closes and returns focus.
- At 360 px the roster row stacks the status chip under the name, the drawer is a bottom sheet with sticky confirm, and axe is clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** work takes a person and a skill, and people can be unavailable.
- **Likely misconception:** reassigning restarts the order or pays twice. The correction: the preview shows carried-over progress and one wage line.
- **First success:** cover a sick hand's order and see it finish on the same day it would have.
- **Teaching order:** status chip -> refusal -> reassign -> absence record -> recovery notice.
- **Safe practice:** Practice mode; reassignment is reversible by pausing the order and nothing is lost.

## Usability risks

- **The order silently duplicates** - prevention: the preview states "progress carries over; no second completion"; recovery: the order history shows one completion.
- **The ill hand is assigned anyway** - prevention: the hand is disabled with the reason in every picker, including the guided wizard; recovery: the refusal keeps the order unchanged.
- **The wage double-posts** - prevention: the preview shows one wage line; recovery: the payroll receipt is linked.
- **The return day is misread** - prevention: the date and the countdown are both shown; recovery: the absence record is the single source.
- **A sick hand appears simply missing** - prevention: sick hands stay listed, disabled, with "sick until day 22" under the name; recovery: the refusal names the hand.
- **An unknown duration reads as zero days** - prevention: "return day not yet known", never "0 days"; recovery: the record updates when the engine posts it.

## Emotional experience and pacing

- **Before:** a calm routine, with care for the crew.
- **During:** a small problem-solving beat - who is out, who can cover, what it costs.
- **After:** relief that the day absorbed the absence; fairness when the hand returns on time.
- **Peak and ending:** the peak is the order completing under its new hand with no loss; the ending is the recovery notice. Remove blame from the ill hand - the card is about coverage, not fault.

## Juice and feedback moments

- **Illness notice** (level 2): a calm amber card names the hand, the day and the orders affected; reduced motion: static card; sound: one low note, opt-in.
- **Order reassigned** (level 1): the queue row shows the new hand and unchanged progress; reduced motion: static row; sound: none.
- **Recovery** (level 3, milestone): the roster chip flips to available and the calendar clears the absence, once; reduced motion: static flip; sound: a short warm chime, opt-in.

## Open questions

- Should an absence ever last long enough to force a hiring decision, or is that a different feature?
- Do students learn more from a refusal or from a disabled option with the reason visible?
- Should illness be a seeded roll the player can replay, or a scenario the teacher sets?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A fixed seed produces the same onset and the same return day on replay.
- [ ] Assigning to an ill hand is refused and leaves the order unchanged.
- [ ] Reassignment moves the order once: one completion, one wage.
- [ ] Recovery restores availability on the stated day and updates the notice.
- [ ] Any disagreement between status, history and notices is surfaced, not hidden.
- [ ] No worker id, order id or tool name appears on the roster or drawer; hands and orders are picked by name and summary.
- [ ] The reassign preview shows carried-over progress, wage before/after with its pay period, and the new finish day before confirm; the receipt repeats them.
- [ ] Sick hands are disabled in place with a visible reason and return day, and the default replacement is never a disabled option.
- [ ] The 360 px drawer is a one-column bottom sheet with no horizontal overflow and axe reports no serious or critical violations.

## Core dependencies (out of scope)

- The seeded Night roll that causes illness and the absence duration are engine authority; the UI displays them (`src/farmbench/engine/labor-system.ts:323-353`).
- Availability gating and scheduler assignment are engine behaviour; the UI shows the verdict.
- Wage and ledger effects are finance-system settlement; the UI reconciles them.
- Worker injuries beyond operational staffing (owner illness, household, succession) are out of scope.
