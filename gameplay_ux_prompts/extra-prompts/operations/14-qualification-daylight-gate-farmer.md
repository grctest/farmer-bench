# Qualification-daylight-gate farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/14-qualification-daylight-gate-farmer.md`. Focus: only qualified, rested operators in daylight bind orders - and the crew board shows exactly why anyone else cannot.

## Player fantasy

You are the foreman who knows the crew. Each worker has skills, authority, a fatigue level and a window of daylight. When you assign a job, only the people who can legally do it light up; everyone else is still there, with a plain reason. Nobody gets quietly skipped, and nobody gets quietly overworked.

## Goals

- **See the crew:** skill, authority, fatigue and daylight availability are visible before assignment.
- **Real qualification:** binding is gated by skill and authority for the operation.
- **Real fatigue:** an over-tired operator fails the gate instead of binding anyway.
- **Real daylight:** only operators inside daylight hours are considered.
- **No skipped order:** the next eligible queued order is chosen, not passed over.
- **Honest waits:** an order with no eligible operator stays queued with a reason.
- **Learning:** the student learns that a farm runs on people with limits.

## Where it appears

- **Guided Farm:** the Crew board - worker cards with skill badges, authority, a fatigue meter and "available until dusk" - and the Assign dialog, where eligible workers are bright and ineligible ones are dimmed with a reason. The order card shows "waiting for a qualified operator".
- **Manual:** the assignment tool form with the operator picker - brief.
- **AI cockpit:** the binding decision with the operator, the gate results and the next queued order - brief.

## Core loop

1. **Notice** the order's needs and the crew's availability.
2. **Choose** an eligible operator from the Assign dialog.
3. **Confirm** the assignment with the worker's hours and the daylight window.
4. **See** the order bind and the worker's fatigue and hours update.
5. **Plan** the rest of the day around daylight and rest.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the Crew board | Work Orders > Crew | - | Worker cards with skills, fatigue and daylight |
| Assign an operator | Order > Assign | Eligible worker | Order binds if the gates pass |
| Swap an operator | Bound order > Swap | Another eligible worker | Old worker released; new one bound |
| Inspect a worker | Worker card | - | Skills, authority, fatigue and today's window |
| Wait for daylight | Order card > Wait | - | Order stays queued with an honest reason |
| Rest a worker | Worker card > Rest | - | Fatigue recovers; availability updates |

- The Assign dialog's operator control is a grouped picker - eligible first, then ineligible with reasons - that defaults to the first eligible worker, never to a disabled one; hours are bounded to the worker's remaining daylight and shift.

## Screens and panels

- **Worker card:** name, skill badges, authority level, fatigue meter with a word ("rested", "tired", "exhausted"), and "available until dusk".
- **Assign dialog:** eligible workers at the top, each with why they qualify; ineligible workers below with a reason ("needs spraying certificate", "too tired", "off shift after dusk").
- **Order card:** "Waiting - no qualified operator free" with the missing requirement.
- **Binding receipt:** worker, hours, operation and the daylight window used.
- **Next-up indicator:** the next eligible queued order and why earlier orders are waiting.
- **Empty state:** "No crew hired. Hire workers to assign orders."

## Feedback and consequences

- **Before commitment:** the assignment preview names the worker, hours, fatigue after and the remaining daylight.
- **After commitment:** the order binds, the worker card updates and the receipt appears.
- **Negative result:** "This order stays queued - no qualified operator is free." with the reason per worker.
- **Never hide:** a fatigue block, a daylight block, or a missing authority - each is a named reason, not a greyed-out name.
- **In-dialog receipt:** assignment ends in the dialog with the binding receipt - worker, hours, operation, daylight window used and fatigue after - plus a "Swap" action, rather than a toast and a closed dialog.
- **Deal visible before commitment:** the preview names the worker, their qualifiers for this operation, fatigue before -> after and the daylight left, so the gates that will be applied are the gates the player saw.

## Progression and unlocks

- **New player:** one worker, one order and the eligibility list.
- **First fatigue:** the fatigue meter and the rest action.
- **Mid game:** daylight windows and the next-up indicator.
- **Later:** planning shifts around skills, rest and dusk.

## Failure and recovery

- "No qualified operator is free for this order - it stays queued." -> the missing requirement is shown.
- "Maya is too tired for another hour. Rest her or pick another operator." -> both actions are inline.
- "This operation needs a certified operator." -> the certification is named and the crew board shows who has it.
- "It is past dusk - this order waits for morning." -> the daylight window is shown.
- Every refusal leaves the order queued and the worker unbound.

## Workers and automation

The crew is the heart of this surface: assignment, fatigue, rest and daylight are all shown per person. An order bound by a night pass follows the same gates, and the morning receipt names the operator and the reason if it did not bind. Automation never overworks a person silently; if a rule would bind an exhausted operator, the receipt says it was refused.

## Accessibility and comfort

- Eligibility is text plus icon; dimmed names still announce their reason.
- Fatigue uses a meter plus a word, not color alone.
- Daylight is a time range ("06:10 - 19:40"), not just a tint on the field.
- The Assign dialog is keyboard-navigable with eligible and ineligible groups announced.
- Reduced motion: the fatigue meter updates without animation.
- Sound is opt-in: a soft confirmation on assignment and a gentle warning at exhaustion.
- Keyboard: the Assign dialog opens with focus on the operator picker, arrow keys move through eligible then ineligible groups (each group announced), Enter assigns, Escape cancels and returns focus to the order card.
- At 360 px the worker card stacks its badges and meter, the Assign dialog's reason text wraps under each name, and no horizontal overflow appears; worker rows and Rest are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows people do the work and can get tired.
- **Likely misconception:** "Any free worker can run any machine." The eligibility list and reasons correct it.
- **First success:** assigning the one qualified, rested worker and seeing the order bind.
- **Teaching order:** worker card -> eligibility list -> fatigue -> daylight -> next-up indicator -> rest.
- **Safe practice:** Practice mode; assignments can be swapped without losing the worker.

## Usability risks

- **An unqualified operator binds** - prevention: the gate is enforced and the dialog only offers eligible workers; recovery: the receipt names the operator and the order can be swapped.
- **A fatigued operator is overworked** - prevention: the fatigue gate blocks and offers rest; recovery: the worker card shows the recovery.
- **The next eligible order is skipped** - prevention: the next-up indicator explains the choice; recovery: the queue order is reportable.
- **Trust risk - the bound operator's reasons are hidden** - prevention: the binding receipt lists qualification, fatigue and daylight; recovery: the worker card is one click away.
- **An ineligible worker is dimmed without a reason** - prevention: every dimmed name carries its reason in text ("needs spraying certificate", "too tired", "off shift after dusk"); recovery: the reason links to the certificate, rest or shift it names.
- **A missing fatigue value reads as rested** - prevention: an unpublished meter says "fatigue not available" and the gate is treated as unknown, never as rested; recovery: the worker card shows the last known value.

## Emotional experience and pacing

- **Before:** responsibility - the crew is depending on a good plan.
- **During:** care while balancing skills, rest and light.
- **After:** pride when the right person does the right job.
- **Peak and ending:** the peak is a perfect assignment at the edge of daylight; the ending is a rested crew at day close. Remove the feeling that workers are faceless resources.

## Juice and feedback moments

- **Assignment** (level 1): the worker chip connects to the order and the hours tick; reduced motion: chips appear joined; sound: a soft confirmation, opt-in.
- **Order binds** (level 2): the receipt stamps with the worker's name and the daylight window; reduced motion: static receipt; sound: a two-note chime, opt-in.
- **Crew day complete** (level 2): the board shows everyone rested or done; reduced motion: final board; sound: a quiet end-of-day tone, opt-in.

## Open questions

- How should fatigue be taught without making the first day feel punishing?
- Should daylight be a hard gate or a soft warning for urgent harvest work?
- Can a student override a gate with an explicit risk acknowledgement, and would that teach the right lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An unqualified or over-fatigued operator cannot bind an order.
- [ ] Only operators inside daylight hours are considered.
- [ ] The next eligible queued order is selected, and skipped orders show why they wait.
- [ ] The bound operator's qualification, fatigue and daylight window are inspectable.
- [ ] An order with no eligible operator stays queued with a named reason.
- [ ] No raw worker id, skill code or JSON appears on a player surface; workers read by name and skills by their plain names.
- [ ] Every gate reason is visible text (skill, authority, fatigue, daylight) and the default operator is never a disabled one.
- [ ] The preview shows hours, fatigue after and daylight left before confirm, and the receipt repeats them after.
- [ ] A test names the gate: an exhausted or unqualified operator cannot bind, and the next eligible queued order is the one that binds.

## Core dependencies (out of scope)

- The engine owns qualification, authority, fatigue and the daylight gate; the UI displays the decision and never re-implements it.
- Worker stats and rosters come from the labour systems; the crew board reflects them.
- The scheduler's queue selection is engine authority; the UI explains the outcome.
