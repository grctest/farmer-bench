# Readiness-blind-spot farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/03-readiness-blind-spot-farmer.md`. Focus: the herd and crew experience of readiness that names the exact due chore, the day it is due, and the tool - or working alternative - that satisfies it.

## Player fantasy

You walk the barn in the morning and the animals tell you exactly what they need: not a vague "unhappy" flag, but "goats need hoof trimming by day 14, use the farrier's kit". When the usual tool is out of reach, the barn still offers a path. You never stand in front of a sick animal wondering what the game wants from you.

## Goals

- **Name the chore**: every readiness state says what is due in plain language - feed, water, vet check, hoof trim, shearing - not just "busy" or "neglected".
- **Name the day**: each due chore carries the day it is due and how many days remain.
- **Name the tool**: each due chore names the tool or capability that satisfies it before the player commits.
- **Offer an alternative**: when a capability is blocked, readiness names a usable alternative instead of a dead end.
- **Mirror the detail**: crew readiness carries the same specificity as herd readiness, not a coarse summary.
- **Close the loop**: after the chore, readiness updates so the player can see it is resolved.
- **Teach care**: the player learns the care rhythm of each species by doing, without a wiki.

## Where it appears

- **Guided Farm:** the herd care card, the individual animal drawer, the crew readiness card, the chore queue, the day-ahead care preview in the day recap, and journal entries for due and completed chores.
- **Guided Farm:** a care alert chip on the farm desk when a chore is due today or overdue.
- **Manual:** the animal-care form with species and pen pickers, the chore picker, and a "blocked capability" field that shows alternatives.
- **AI cockpit:** the job view lists the readiness records it received - chore, due day, named tool, blocked capability and alternative - and flags any record missing one of them.

## Core loop

1. **Notice** the care chip and the due count on the herd card.
2. **Open** the animal or pen to see the exact chore, due day and the tool that solves it.
3. **Choose** the chore or an alternative when the primary capability is blocked.
4. **Confirm** after a preview of cost, time and the animal's expected state.
5. **See** the animal's readiness change and a journal line close the chore.
6. **Plan** the next care round from the day-ahead preview.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open care card | Farm desk | Herd or pen | Due chores with day, tool and alternative |
| Start a chore | Care card | Animal, chore | Opens the care form with the animal preselected |
| Choose alternative | Care form | Blocked capability | Swaps to a working tool and explains the trade-off |
| Assign crew | Crew card | Worker, chore | Queues the chore with owner hours and a due day |
| Snooze a chore | Animal drawer | Days | Moves the reminder, never the due day |
| View care history | Animal drawer | - | Past chores, outcomes and neglect episodes |

- The animal, pen, species and chore are pickers with labels and current readiness; the only typed number is snooze days, bounded 1 to the remaining days before due (defaulting to 1) with a "days" unit, and it never moves the due day.
- The alternative-tool picker lists only working tools, each with its trade-off line (cost, time, skill) so the swap is a choice between named options, not a hidden fallback.

## Screens and panels

- **Herd care card:** one row per animal group - species, readiness state, due chore, due day, days remaining, and a tool chip.
- **Animal drawer:** condition, neglect meter with its source, due chore, blocking reason, alternative, and care history.
- **Crew readiness card:** the same shape as the herd card - worker, state, assignment, due day, tool - so a blocked worker is as legible as a blocked animal.
- **Chore queue:** sorted by due day, overdue first, each item with its enabling tool and owner.
- **Day-ahead preview:** "Tomorrow: 2 chores due, 1 blocked" with the blocked one expanded.
- **Empty state:** "No care is due today. Next due: day 21, shearing." rather than a blank card.

## Feedback and consequences

- **Before commitment:** the preview names the cost, the time the chore takes, the animal affected and the expected readiness change.
- **After commitment:** the readiness row updates from due to done-to-today, and the journal records the chore, the tool and the caretaker.
- **Blocked capability:** the row stays visible with the reason and the alternative; it never silently disappears.
- **Neglect:** overdue chores escalate visibly - amber at one day overdue, red with a consequence preview after that - and the consequence is stated before it happens.
- **Never hide:** a blocked chore, a missing due day, a neglect consequence, or a chore with no working tool.
- **Trust:** the due day is the engine's day, and the days-remaining number is derived from it, not estimated by the UI.

- **In-dialog receipt:** a finished chore leaves a receipt on the care form - chore, animal, tool used, cost and time, readiness before -> after - with "Next chore" when the queue has more, and the same summary lands in the care history.
- **The deal is visible before commitment:** the preview names cost, time, the animal's expected readiness change, and - when the tool is blocked - the alternative with its trade-off, so the player never starts a chore that cannot finish.

## Progression and unlocks

- **New player:** one species, one chore type, a tool chip and a due day.
- **First week:** alternatives appear when a tool is unavailable; the crew card mirrors the herd detail.
- **Mid season:** multiple species, the chore queue and the day-ahead preview.
- **Later:** care history and neglect episodes become a season record the player can learn from.

## Failure and recovery

- "The vet is unavailable until day 9." -> the row names the date and the alternative care that works now.
- "This chore has no tool." -> the card says so, offers the closest valid action, and files a care note.
- "The chore was started but not finished." -> the queue shows it in progress with the remaining hours.
- "This animal is neglected and the consequence is due tomorrow." -> the preview states the consequence and the recovery chore.
- Every failed chore attempt stays in the care history with its reason and the next valid action.

## Workers and automation

Crew readiness is part of the same care story: a worker shows the chore assigned, the due day, the hours owned and whether a skill or tool blocks them. Auto-assign is opt-in and labelled; the player can always see which chores a crew will handle and which fall back to the owner.

## Accessibility and comfort

- Care rows are keyboard reachable; the drawer traps focus and restores it on close.
- Readiness states are icon plus text plus a number ("due in 2 days"), never color alone.
- Days, hours and counts use tabular figures with units.
- Reduced motion removes the escalation pulse; the amber and red states remain as text.
- Species and chore names get first-use tooltips; the copy stays at an 8th-grade level.

- Keyboard path: care rows are a list, Enter opens the drawer, Escape closes it and returns focus to the row, and the alternative-tool picker is arrow-navigable with the blocked tool announced as disabled plus its reason.
- 360 px: the care card stacks due day and tool chip under the species line with no horizontal overflow; chore rows and tool chips are 44 px; axe is clean for serious/critical issues with the drawer open; the readiness row's accessible name carries the same chore, due day and days-remaining words that are visible ("Goats, hoof trim due day 14, in 2 days").

## Player mental model and learnability

- **Prerequisites:** the student knows animals need care and that a day has phases.
- **Likely misconception:** "Neglected means the animal is already lost." The drawer separates the neglect meter from the consequence preview, so the player sees that recovery is still possible.
- **First success:** clearing one blocked chore through its alternative and watching the readiness row turn done.
- **Teaching order:** due chore -> due day -> tool chip -> alternative -> crew mirror -> neglect consequence, introduced as each first occurs.
- **Safe practice:** practice mode; chores can be paused, and snoozing a reminder never moves the due day.

## Usability risks

- **"Busy" is mistaken for "healthy"** - prevention: every state names the chore and the due day; recovery: the drawer shows what busy means for that animal.
- **A blocked capability reads as a dead end** - prevention: the row always shows an alternative or says none exists; recovery: the alternative is preselected in the form.
- **Crew readiness is too coarse to act on** - prevention: the crew card uses the same fields as the herd card; recovery: expand a worker to their assignment detail.
- **Trust risk: days remaining is a UI guess** - prevention: it is derived from the engine's due day and labelled as such; recovery: the due day itself is always shown.

- **A blocked chore's primary button is disabled with no visible reason** - prevention: the reason ("vet unavailable until day 9") sits beside the disabled button and the alternative is preselected; recovery: the alternative path completes the same care with a different tool.
- **A missing due day is read as "not due"** - prevention: an absent due day shows "due day not reported" with the source link, never a blank that reads as zero; recovery: the animal drawer's care history shows the last known cadence.

## Emotional experience and pacing

- **Before:** the gentle responsibility of walking the barn.
- **During:** focus - each animal is a clear, bounded task rather than a nagging worry.
- **After:** relief and competence when the care queue closes.
- **Peak and ending:** the peak is rescuing an animal from a neglect spiral with the alternative tool; the ending is the evening care summary. Remove the guilt of not knowing what an animal needs.

## Juice and feedback moments

- **Chore completed** (level 2): the readiness row settles to done and the care queue shortens; reduced motion: static row; sound: soft animal cue, opt-in.
- **Blocked chore rescued** (level 2): the alternative chip takes over and the warning clears; reduced motion: instant swap; sound: none.
- **Neglect resolved** (level 3): the meter returns to healthy and the history records the recovery; reduced motion: static meter; sound: warm chime, opt-in.

## Open questions

- How much care detail can a player hold before the herd card becomes a wall of chores?
- Should a blocked capability always offer an alternative, or is some scarcity part of the lesson?
- Does a due day need a countdown, a calendar date, or both for students to plan?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every due chore names the chore, the due day and the tool that satisfies it.
- [ ] A blocked capability shows a usable alternative or explicitly says none exists.
- [ ] Crew readiness carries the same chore, due-day and tool detail as herd readiness.
- [ ] Completing a chore updates the readiness row and records it in the care history.
- [ ] A neglect consequence is previewed before it happens and a recovery path is shown.
- [ ] The chore form ends in an in-dialog receipt (tool, cost, readiness before -> after) and the preview names the alternative when the primary tool is blocked.
- [ ] Snooze days are bounded below the due day with a unit, and every readiness number is unit-labelled and derived from the engine's due day.
- [ ] At 360 px the care card stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues with the drawer open.
- [ ] A test names the closed loop: completing a chore turns the readiness row from due to done and records the tool and caretaker in the care history.

## Core dependencies (out of scope)

- Care due dates, neglect computation and their consequences are engine-owned; the UI displays them.
- The readiness fields the observation carries - and whether an alternative tool exists - are engine contract.
- Crew assignments, owner hours and skill blocking are engine state.
- If readiness omits a due day or an alternative, that is an engine observation fix, not a UI guess.
