# Waste duty - gameplay UX prompt

> Adapted from `prompts/plan-prompt/manure-06-waste-duty.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the one who keeps the farm from rotting. Every week the collection truck comes, the dead-stock clock is always running somewhere, and a spill is one bad afternoon away. Your job is a clean duty board: nothing overdue, nothing spilled, and the pollution rider there when the unexpected happens.

## Goals

- Make the duty wheel legible: eleven kinds of duty, each with a due date and a consequence.
- Teach the recurring rhythm: weekly collection, a 24-72 hour dead-stock window, a 14-day notice to comply.
- Show the cost of a miss in plain money and the recovery step.
- Make the pollution rider understandable: what it covers, what it costs, when to activate it.
- Give a real urgency ladder - calm board, amber due-soon, red overdue - without panic.
- Keep the whole thing recoverable: a missed pickup is a fee and a reschedule, not a lost season.

## Where it appears

- **Guided Farm:** a Waste duties card in the Manure hub with a weekly board; an urgent dead-stock banner when it appears; an inbox notice for a compliance letter.
- **Manual:** More Tools index > Manure > Waste (view duties, schedule collection, dispose of stock, activate rider); Records directory > Compliance > Waste.
- **AI cockpit:** the model's duty handling - what it scheduled, missed or paid - in the trace.

## Core loop

1. **Notice** the duty board and any due-soon chip.
2. **Choose** a duty: schedule the collection, handle dead stock, respond to a notice.
3. **Confirm** the pickup or disposal and its cost.
4. **See** the duty clear, the receipt post and the board calm down.
5. **Check** the next due date and the rider status.
6. **Repeat** weekly, and respond fast when a dead-stock timer starts.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View duty board | Waste card | - | Eleven duties with status and due dates |
| Schedule collection | Duty row > Schedule | Date | Weekly pickup booked |
| Dispose of dead stock | Dead-stock card | Animal, method | Disposal recorded within the window |
| Respond to a notice | Notice card | Report | Notice answered or escalated |
| Activate pollution rider | Rider card | Coverage | Rider active with a premium |
| View penalties | Waste card > History | - | Each miss, fine and recovery |

- **Control specificity:** the collection date is a bounded date picker (minimum tomorrow, maximum the duty's interval horizon, default the next open slot); dead-stock disposal takes a bounded whole-number animal count (maximum the animals on hand) and a method from a short list.
- **Picker over id:** the animal list, the collection contractor and the rider coverage tier are picked from the farm's lists with a label ("Poultry incinerator - $X per pickup"), never typed as an id.

## Screens and panels

- **Duty board:** a weekly grid with each duty as a row - duty name, next due, status chip (Clear / Due soon / Overdue), penalty if missed, and a next action.
- **Dead-stock card:** a bold countdown in hours, the animal list, disposal options and the pickup request. It is the loudest card on the screen when active.
- **Notice-to-comply card:** the notice type, the issue date, the 14-day countdown, what is asked and the "Respond" action.
- **Rider card:** coverage summary, premium quote and current status.
- **Penalty history:** each miss with its fine and how it was resolved.
- **Empty state:** "No waste duties yet. They start when you have animals or stored manure."

## Feedback and consequences

- **Before:** the cost of the pickup or disposal and the penalty you avoid.
- **After:** a receipt line in the ledger and the duty reset to Clear with the next date.
- **Warnings:** due within 24 hours, dead-stock window closing, notice deadline, spill reported.
- **Urgency ladder:** a single red banner for a closing dead-stock window; no red for routine pickups.
- **In-dialog receipt:** scheduling, disposal, notice response and rider activation each keep a receipt - what was done, the cost or premium, the next due date - with "Done" rather than closing into a toast.
- **Deal visible before commitment:** a pickup shows the cost and the penalty avoided; rider activation shows the premium and what it covers before the player confirms.

## Progression and unlocks

- Unlocks with the first animal or the first stored manure.
- Tutorial chain: read the board -> schedule one pickup -> handle one dead stock -> read a notice.
- Later: a full 11-duty rotation, rider management, and a clean-year streak.

## Workers and automation

- Collection and disposal are work orders assigned to a crew or contractor; the crew panel shows them.
- The duty board can auto-schedule routine pickups if the player opts in, but urgent duties always ask.
- AI mode: the cockpit shows how a model prioritised duties and where it was late.

## Accessibility and comfort

- Countdowns are text with an hours value, not a ticking animation alone.
- Status uses words plus icon.
- The board is a keyboard-navigable table with a caption.
- The dead-stock banner is announced once as a polite alert, with a link, not repeatedly.
- Reduced motion stops the countdown pulse.
- Keyboard path: the duty board is arrow-navigable by row, the dead-stock card's Dispose action is reachable without leaving the board, Escape closes the schedule sheet with a discard guard, and focus returns to the duty row.
- At 360 px the board becomes one row card per duty (name, due, status word, next action) with no horizontal overflow, and Schedule/Dispose/Respond targets stay at least 44 px; the hours countdown is a live region announced politely once, and the status chips pass axe with names matching their words.

## Failure and recovery

- "The collection was missed; a $5 base spill penalty and a rebooking fee posted." -> "Reschedule".
- "The dead-stock deadline expired; a penalty posted." -> "Dispose now" and "View the notice".
- "A notice to comply is open; you have 9 of 14 days left." -> "Respond".
- "A spill was reported; the pollution rider is not active." -> "Activate rider" or "Pay the liability".
- Every miss leaves a visible history entry and a next step.

## Player mental model and learnability

- **Prerequisites:** the student has animals or stored manure and can read a due date on a task board.
- **Likely misconception:** all eleven duties are the same kind of chore. The board shows each duty with its own interval and penalty, and the dead-stock card is visually loudest because its window is hours, not weeks.
- **First success:** schedule one weekly collection and see the row reset to Clear with a receipt.
- **Teaching order:** the duty board, scheduling, the dead-stock window, the notice to comply, then the pollution rider.
- **Safe practice:** every miss leaves a history entry with a fine and a next step, so nothing is unrecoverable.

## Usability risks

- **Treating the dead-stock window like a weekly chore** - prevention: a bold hours countdown and a single red banner mark it as the urgent one; recovery: "Dispose now" stays available after the deadline with the penalty shown.
- **Ignoring a notice to comply** - prevention: the notice card shows the 14-day countdown and the "Respond" action; recovery: responding late explains what the escalation is.
- **Activating the rider without understanding coverage** - prevention: the rider card summarizes coverage and premium before activation; recovery: the spill path shows rider active or liability due.
- **Trusting a calm board when a duty is due soon** - prevention: amber Due soon chips appear before red Overdue; recovery: penalty history shows each miss and its resolution.
- **A dead-stock window read as zero when the clock is unknown** - prevention: if the window has not started to be published, the card says "window not started" rather than 0 hours; recovery: once an animal is recorded the countdown begins and is announced.
- **A rider premium read as settled before quoting** - prevention: the premium is labelled a quote until activation, and coverage is summarized in words; recovery: the receipt shows the premium charged.
- **A schedule sheet that traps the player** - prevention: Escape closes it and returns focus to the duty row; recovery: an unscheduled duty keeps its Due soon chip.

## Emotional experience and pacing

- **Before:** mild weekly pressure - the wheel turns whether you look or not.
- **During:** triage - routine pickups are calm, the dead-stock timer is sharp focus.
- **After:** relief when the board is calm and the rider is in place.
- **Peak and ending:** clearing a closing dead-stock window is the peak; a clean-year streak is the ending. Remove panic from routine work.

## Juice and feedback moments

- **Collection scheduled** (level 1): the row shows the booked date and returns to Clear after pickup; reduced motion: instant row update; sound: none.
- **Dead-stock resolved** (level 2): the countdown clears and the banner retracts once; reduced motion: static banner removal; sound: none.
- **Notice responded** (level 1): the countdown stops and the notice closes with a receipt; reduced motion: same; sound: none.
- **Rider activated** (level 2): the card shows Active with the premium and coverage; reduced motion: static state; sound: soft stamp, opt-in.

## Open questions

- Is a single red banner enough for the dead-stock window, or does it need to follow the player across screens?
- Do students learn the rider's value before a spill, or only after an uninsured one?
- Eleven duties: should the board start with three and unlock the rest, or show all from day one?

## Acceptance criteria

- [ ] A student can see all duties, their due dates and their consequences.
- [ ] A weekly collection can be scheduled and its receipt appears in the ledger.
- [ ] The dead-stock window is urgent, visible and recoverable.
- [ ] A notice to comply shows the countdown and a response action.
- [ ] Missing a duty posts a specific penalty and a recovery step, never a silent failure.
- [ ] The pollution rider can be quoted, activated and understood.
- [ ] The board is readable by keyboard and screen reader.
- [ ] No raw tool name, duty code or contractor id appears on the board or in the sheets; duties are named in words.
- [ ] Dates and animal counts are bounded, unit-labelled and defaulted, and the rider premium is labelled a quote until activation.
- [ ] Each pickup, disposal, notice response and rider activation ends in an in-dialog receipt with its cost and next due date.
- [ ] The board reflows to one card per duty at 360 px with no horizontal overflow, and the dead-stock countdown is announced politely.

## Core dependencies (out of scope)

- The eleven duty kinds, weekly interval, dead-stock hour window, notice days and penalty amounts are engine constants.
- The pollution rider premium and liability are server-side pricing.
- Whether disposal compounding applies under a ruleset is engine configuration.
- The Night tick that advances waste deadlines is server-side; the UI reflects settled state.
