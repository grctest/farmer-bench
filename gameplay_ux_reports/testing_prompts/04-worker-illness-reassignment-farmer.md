# Worker illness and reassignment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/04-worker-illness-reassignment-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk shows ill badges, coverage gaps with the illness days remaining and a reassignment suggestion, and the task wizard previews one base wage, but there is no absence record with a return day, no disabled-with-reason hand in the picker, no single reassignment transaction with carried progress, and no recovery notice.

## What the prompt asks for

- Illness onset and duration are deterministic for a fixed seed, so a replay shows the same absence.
- The absence is bounded and remembered: the hand is unavailable for a stated, persisted number of days and returns on the day the game said.
- Assigning work to the ill hand is refused without changing the order, and the refusal names who is unavailable and until when.
- Reassignment is one clean transaction: no duplicate completion, no lost progress, no double wage.
- The Night pass clears an expired absence and the hand returns with status and notice updated.
- Notices, worker status and the state summary agree across the illness and recovery ticks.
- The roster shows status as icon + text, the return day as date and relative count, and the wage in tabular figures.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Deterministic onset and return shown | no | no | no | Seed is stripped from views (`preview-details.ts:9`); no absence record exists |
| Status chip "sick until day N" | partial | partial | no | `people-desk.tsx:210-215` shows Ill; `crew-plan.ts:505-511` composes "illness recorded, N days remaining"; no return day |
| Assigning to an ill hand refused, order unchanged | partial | partial | no | Flags listed in the picker (`worker-task-wizard.tsx:182-186`); the option stays enabled and only the engine refusal reports it |
| Reassignment as one transaction with carried progress | no | no | no | `crew-plan.ts:355-394` only lists hints with `reassignable: true`; no reassign action exists in `action-catalog.ts` |
| Recovery restores availability with a notice | no | no | no | No recovery card or journal event; `feedback.ts:5-20` has no worker channel |
| Record consistency across status, history, notices | partial | partial | no | Roster, gaps and payroll all derive from `context.workers`, but there is no absence record or notice to disagree with |
| Wage preview and no double wage | partial | partial | no | `worker-plan.ts:54-68` base estimate; `worker-task-wizard.tsx:88-116` shows one wage line and an "estimate only" note |
| Absence on the calendar | no | no | no | `taskQueue` (`crew-plan.ts:266-319`) has due day and days left, but no calendar renders absence |
| Worker illness survives `illness` object shape | partial | partial | no | `crew-plan.ts:200-202` and `:505-511` read an `illness` object; `worker-plan.ts:23-24` and `workforce-panel.tsx:99-103` only read `ill === true` |

## Gaps

- No absence record. The roster's Ill badge (`people-desk.tsx:211`) carries no onset, duration, expected return or source; `coverageGaps` knows the days remaining (`crew-plan.ts:505-511`) but it is a one-line detail inside a gap list, not a durable record.
- The picker is not honest about availability. `workerChoices` (`worker-plan.ts:13-46`) returns flags but no availability boolean, and `worker-task-wizard.tsx:140-192` renders every hand as selectable; only the engine refusal stops the assignment, after the fact.
- The refusal is generic. `NO_CREW` is explained in `language.ts:27`, but nothing says "Jordan is sick until day 22; the order was not changed".
- Reassignment does not exist as a verb. `absenceHints` marks the task `reassignable: true` (`crew-plan.ts:390`), yet no catalog action or wizard moves an order to another hand; the player must cancel and re-issue, which is exactly the duplicate/lost-progress risk the prompt names.
- No progress-carry statement. There is no preview that says "remaining work carries over; no second completion".
- No recovery notice. When an illness expires, the Ill badge simply disappears on the next context refresh; nothing is announced, and the day recap cannot mention it because `FarmDelta` tracks only cash, inbox, alerts, deadlines, day and phase (`feedback.ts:5-20`).
- Two data shapes are read inconsistently: the crew plan understands an `illness` object with `daysRemaining`, while the task wizard and the main-screen Crew panel only understand `ill === true` (`worker-plan.ts:23-24`, `workforce-panel.tsx:99-103`), so a hand can look healthy in one place and absent in another.
- The main-screen Crew panel uses raw tool names as buttons (`workforce-panel.tsx:12-17`, `:131-142`), which fails the "no tool name" bar before illness is even involved.

## Proposed UX

- **People desk, "Absences" strip (one row per absent hand):** name, status chip Sick, "until day 22 (in 3 days)", the source in words ("a seeded Night roll"), and the affected orders as chips. Empty state: "Everyone is healthy today. Absences will appear here with their return day."
- **Assignment drawer:** hands are sorted by fit; unavailable hands stay visible but disabled with the reason and the return day, and a "soonest available" sort option. The order's own progress is shown at the top of the drawer so it is never lost from view.
- **Refusal card:** "Jordan is sick until day 22. The order was not changed. Pick another hand or wait." with both choices as buttons.
- **Reassign preview:** order, old and new hand, the wage delta for the day, the remaining work that carries over, and the sentence "one completion, one wage". Confirm moves the order once.
- **Recovery notice:** a calm journal entry and an inbox card: "Jordan is back. Availability restored on day 22." linking to the roster.
- **Consistency row:** if status, order history and notices disagree, a small "records disagree" card names all three values and offers the record of truth; never silently pick one.
- **Primary flow:** notice the sick chip -> open the affected orders -> choose a replacement from the qualified free hands -> read the preview -> confirm -> see the order continue -> dismiss the recovery notice when the hand returns.

## Data and server needs

- Project a bounded absence record per worker: `onsetDay`, `durationDays`, `expectedReturnDay`, `source` (seeded roll, scenario), and the affected task ids.
- Normalize the illness shape: expose `illness.daysRemaining` (or a single `unavailableUntilDay`) on `TurnContext.workers` so every panel reads the same field.
- Provide the reassignment tool route (or a wizard that composes pause + assign) with an envelope carrying `carriedProgress`, `wageDeltaCents` and `completionCount: 1`.
- Add a `worker` channel to the day delta or a notice feed so recovery can appear in the recap (`feedback.ts` currently has none).
- Expose the seeded source as a label only; keep `redactSeeds` (`observation.ts:77`) applied and never show the seed.
- Surface scheduler refusals with the unavailable worker id, the reason and the return day instead of a bare `NO_CREW`.

## Accessibility

- Keyboard path through the roster, the assignment drawer and the reassign preview; focus returns to the order after a refusal.
- Status is icon + text + colour: available, sick, recovering - never a red dot alone.
- The return day is a date and a relative count ("day 22 · in 3 days"), both shown.
- Reduced motion: no shake on refusal; the card settles once.
- Wage numbers in tabular figures with the pay period named.

## Player mental model and learnability

- **Prerequisites:** work takes a person and a skill, and people can be unavailable.
- **Likely misconception:** reassigning restarts the order or pays twice. The correction: the preview shows carried-over progress and the single wage.
- **First success:** cover a sick hand's order and see it finish on the day it would have.
- **Teaching order:** status chip -> refusal -> reassign -> absence record -> recovery notice.
- **Safe practice:** Practice mode; reassignment is reversible by pausing the order, and nothing is lost.

## Usability risks

- **The order silently duplicates** - prevention: the preview states "progress carries over; no second completion"; recovery: the order history shows one completion.
- **The ill hand is assigned anyway** - prevention: the hand is disabled with the reason; recovery: the refusal keeps the order unchanged.
- **The wage double-posts** - prevention: the preview shows one wage line; recovery: the payroll receipt is linked.
- **The return day is misread** - prevention: date and countdown together; recovery: the absence record is the single source.

## Emotional experience and pacing

- **Before:** a calm routine, with care for the crew.
- **During:** a small problem-solving beat - who is out, who can cover, what it costs.
- **After:** relief that the day absorbed the absence; fairness when the hand returns on time.
- **Peak and ending:** the peak is the order completing under its new hand with no loss; the ending is the recovery notice. Remove blame from the ill hand - the card is about coverage, not fault.

## Juice and feedback moments

- **Illness notice** (level 2): a calm amber card names the hand, the day and the affected orders; reduced motion: static card; sound: one low note, opt-in.
- **Order reassigned** (level 1): the queue row shows the new hand and the unchanged progress; reduced motion: static row; sound: none.
- **Recovery** (level 3, milestone): the roster chip flips to available and the calendar clears the absence once; reduced motion: static flip; sound: a short warm chime, opt-in.

## Open questions

- Should an absence ever last long enough to force a hiring decision, or is that a different feature?
- Do students learn more from a refusal or from a disabled option with the reason visible?
- Should illness be a seeded roll the player can replay, or a scenario the teacher sets?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A fixed seed produces the same onset and the same return day on replay.
- [ ] Assigning to an ill hand is refused and leaves the order unchanged.
- [ ] Reassignment moves the order once: one completion, one wage.
- [ ] Recovery restores availability on the stated day and updates the notice.
- [ ] Any disagreement between status, history and notices is surfaced, not hidden.

## Core dependencies (out of scope)

- The seeded Night roll that causes illness and the absence duration are engine authority; the UI displays them.
- Availability gating and scheduler assignment are engine behaviour; the UI shows the verdict.
- Wage and ledger effects are finance-system settlement; the UI reconciles them.
- Worker injuries beyond the operational staffing scope (owner illness, household, succession) are out of scope.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No absence record. The roster's Ill badge (`people-desk.tsx:211`) carries no onset, duration, expected return or source; `coverageGaps` knows the days remaining (`crew-plan.ts:505-511`) but it is a one-line detail inside a gap list, not a durable record.
  - The picker is not honest about availability. `workerChoices` (`worker-plan.ts:13-46`) returns flags but no availability boolean, and `worker-task-wizard.tsx:140-192` renders every hand as selectable; only the engine refusal stops the assignment, after the fact.
  - The refusal is generic. `NO_CREW` is explained in `language.ts:27`, but nothing says "Jordan is sick until day 22; the order was not changed".
  - Reassignment does not exist as a verb. `absenceHints` marks the task `reassignable: true` (`crew-plan.ts:390`), yet no catalog action or wizard moves an order to another hand; the player must cancel and re-issue, which is exactly the duplicate/lost-progress risk the prompt names.
  - No progress-carry statement. There is no preview that says "remaining work carries over; no second completion".
  - No recovery notice. When an illness expires, the Ill badge simply disappears on the next context refresh; nothing is announced, and the day recap cannot mention it because `FarmDelta` tracks only cash, inbox, alerts, deadlines, day and phase (`feedback.ts:5-20`).
  - Two data shapes are read inconsistently: the crew plan understands an `illness` object with `daysRemaining`, while the task wizard and the main-screen Crew panel only understand `ill === true` (`worker-plan.ts:23-24`, `workforce-panel.tsx:99-103`), so a hand can look healthy in one place and absent in another.
  - The main-screen Crew panel uses raw tool names as buttons (`workforce-panel.tsx:12-17`, `:131-142`), which fails the "no tool name" bar before illness is even involved.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
