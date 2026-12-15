# Sorting-rasterization farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/05-sorting-rasterization-farmer.md`. Focus: a dispatch queue the player can explain and a field map they can trust - exact progress even when the picture simplifies.

## Player fantasy

You stand at the dispatch board with a fair, legible line of work. When a job jumps ahead you can see exactly why, when a bigger job takes the machine you see the smaller one pause and keep its place, and the field map shows what was actually worked - never a drawing that flatters or exaggerates.

## Goals

- **Explainable order:** any player can ask "why is this job next?" and get a plain answer (priority, then age, then id).
- **Fair preemption:** a paused job keeps its place, its progress and its reason, and the machine is visibly released.
- **Truthful map:** the worked area is exactly the worked prefix, recomputed each advance, never appended twice.
- **Bounded detail:** when coverage is too large to draw, the map falls back with a plain note while the percentage stays exact.
- **Stewardship:** the player can see which field was worked and which was only passed over.
- **Learning:** the student learns that a queue is a rule, not a mood.

## Where it appears

- **Guided Farm:** the Queue board with ranked job rows and a "Why this order?" popover, the Field map with a coverage overlay and legend, and the pause banner when a job is preempted. The coverage detail note lives on the order card.
- **Manual:** the scheduler inspector - queue list, priorities, mask statistics and a cell-resolution control - brief.
- **AI cockpit:** the dispatch log with each pass's sorted order, preemptions and mask notes - brief.

## Core loop

1. **Notice** the queue rank, the field overlay and any "detail reduced" note.
2. **Choose** an order to inspect, or set a priority when creating the next one.
3. **Confirm** a priority change or a pause in the order dialog with its effect on the line.
4. **See** the pass result: which order ran, which paused, and how the map changed.
5. **Plan** around the line - queue the harvest before the rain window, or move a low-priority job.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the queue | Queue board | - | Ranked rows with priority, enterprise, age and status |
| Explain an order's rank | Row > Why this order? | - | Tie-break shown in plain language |
| Set priority at creation | New order dialog | Priority | Order enters the line at that rank |
| Pause an active order | Row > Pause | Reason | Machine released; job keeps progress and place |
| Inspect coverage | Field map > Legend | - | Worked cells, percentage and detail state |
| Change map detail | Manual > Scheduler inspector | Cell resolution | Map redraws at the chosen resolution |

- Priority at creation is a bounded whole number with its engine range, a sensible default and the resulting rank previewed beside it; the pause reason is a picker of the engine's reasons, never free text the brief cannot group.

## Screens and panels

- **Queue board:** numbered rows, each with a priority chip, enterprise tag, created day and status; the active row is pinned at the top.
- **Why this order? popover:** "Priority 5. Created day 12 - earlier than #44 on day 13. Same priority, so older wins."
- **Field map:** worked cells in one texture, unworked in another, with a zone outline and a legend; the percentage sits beside it as the authoritative number.
- **Pause banner:** "Order #31 paused - the harvest needed the combine. Progress kept, machine released." with "Resume when free".
- **Coverage detail note:** "Map simplified - over 512 coverage runs. Progress 62% is exact." with a "Details" link.
- **Empty state:** "The queue is empty. Create an order from a field to start the line."

## Feedback and consequences

- **Before commitment:** a priority change previews the new rank; a pause previews that the machine is released and progress kept.
- **After commitment:** the row moves, the banner appears and the map redraws from the new state.
- **Map honesty:** after each advance the overlay equals the worked prefix; the player never sees a cell counted twice.
- **Never hide:** a preemption reason, a fallback note, or a percentage the engine cannot compute - "not available" rather than a guess.
- **In-dialog receipt:** a priority change or pause ends with a short receipt in the order dialog - the old rank and the new one, the machine released, progress kept - with "Do another" and "Done" before it closes.
- **Deal visible before commitment:** the confirm step restates the rank move, the machine that will be released and the progress that will be kept, so a jump in the line is agreed to, not discovered.

## Progression and unlocks

- **New player:** one order in the queue and the field map at a single detail level.
- **First preemption:** the pause banner and "keep my place" copy appear the first time a harvest jumps ahead.
- **Mid game:** the Why-this-order popover, priority at creation and the coverage note.
- **Later:** the scheduler inspector and detail control for students who want to understand the machinery.

## Failure and recovery

- "This order's detailed map isn't available - it covers too many cells. Progress: 62%." -> the percentage and the work log remain.
- "The queue changed while you were looking. Refreshed." -> rows keep their ids so the player can follow one job.
- "That order can't pause - it is already finished." -> the finished record is linked.
- "The map couldn't be drawn safely. Your progress is unchanged - report this." -> a report action keeps the order id and the pass number.
- Every refusal leaves the queue and the map unchanged and is kept in the journal.

## Workers and automation

The queue is the crew's assignment order: each active row names the machine and crew it holds, and a preemption visibly returns them. The map's worked cells come from the crew's actual passes, not from elapsed time. Automation at night can reorder or pause work, and the morning receipt lists every queue change with the rule that made it.

## Accessibility and comfort

- Rank is text ("#3"), not position alone; the active row is marked with an icon and a label.
- The map has a text alternative: "62% worked, 3 zones, detail simplified", and the percentage is always available without the image.
- Worked versus unworked uses texture and outline, not only hue.
- Keyboard: the queue is a list with arrow navigation and Enter for details; the map legend is focusable.
- Reduced motion: the overlay jumps to the new state; the pause banner appears without sliding.
- The queue and the order dialog work with keyboard alone - Tab reaches priority, reason and confirm, Enter opens a row's details - and every control is a 44 px target.
- At 360 px the ranked rows stack (rank, enterprise and status on one line, the age below) with no horizontal overflow of the queue, the map legend or the detail note.

## Player mental model and learnability

- **Prerequisites:** the student knows jobs compete for the same machines.
- **Likely misconception:** "The map looks coarser, so my progress is wrong." The legend separates the exact percentage from the simplified drawing.
- **First success:** asking why an order is next and getting an answer that matches the row data.
- **Teaching order:** queue rank -> why this order -> preemption banner -> map legend -> coverage note.
- **Safe practice:** Practice mode; pausing and reprioritizing are reversible on the queue.

## Usability risks

- **An order jumps the line with no explanation** - prevention: every rank has a why-popover and a stable tie-break; recovery: the popover shows the compared orders.
- **Preemption loses progress or the machine** - prevention: the banner states what was kept and released; recovery: resume keeps the same order id and progress.
- **The map doubles a cell or appends instead of recomputing** - prevention: the overlay is redrawn from total progress each advance; recovery: "Report this map" keeps the pass number.
- **Trust risk - the fallback looks resolution-driven** - prevention: the note names the cap that caused it; recovery: the detail drawer shows runs, cells and resolution side by side.
- **A paused row is disabled with no visible reason** - prevention: the pause controls stay enabled and the preemption banner carries the reason; recovery: "Resume when free" restores the row with the same id and progress.
- **A missing percentage reads as zero** - prevention: an unavailable coverage value shows "not available", never 0% or an empty bar; recovery: the work log still states what was done.

## Emotional experience and pacing

- **Before:** curiosity - the line is busy and the day is moving.
- **During:** clarity while reading ranks and watching the map fill; no suspicion that the queue is arbitrary.
- **After:** fairness - even the paused job feels treated well.
- **Peak and ending:** the peak is a well-explained jump or a beautifully complete map; the ending is the day's dispatch summary. Remove the feeling of "the game is cheating my queue".

## Juice and feedback moments

- **Dispatch pass** (level 1): the active row advances one step and the machine chip moves; reduced motion: instant row update; sound: none.
- **Map fills a zone** (level 2): the worked texture sweeps to the zone edge and the percentage ticks to its settled value; reduced motion: final texture and number; sound: a soft brush, opt-in.
- **Preemption** (level 2): the paused row keeps its badge while the machine chip visibly reattaches to the urgent job; reduced motion: chips swap in place; sound: a short priority blip, opt-in.

## Open questions

- Should students be able to edit priority after creation, or only at creation?
- What is the right default cell resolution for a readable map on a classroom screen?
- Should the Why-this-order popover compare two orders side by side, or explain one rank at a time?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Queue order is deterministic and explainable: priority first, then created tick, then id.
- [ ] A preempted order is paused with its reason shown, keeps its progress, and releases the machine.
- [ ] The coverage overlay equals the worked prefix after every advance - no appended or doubled cells.
- [ ] When a coverage cap forces the permille fallback, the note names the cap and the percentage stays exact.
- [ ] When the grid is unavailable, the map shows an honest unavailable state instead of a blank or corrupt drawing.
- [ ] No raw order id, tool name or JSON appears on a player surface; ids stay in hover titles or the details disclosure, and the rank reads "#3 - priority 5, created day 12".
- [ ] Priority is bounded to the engine's range, unit-free but whole-numbered, defaulted, and the resulting rank is previewed next to the field.
- [ ] The pause confirm shows the deal first - machine released, progress kept, rank held - and the result ends in a receipt inside the dialog.
- [ ] A test names the fallback behaviour: crossing the run cap keeps the exact percentage and the note names the cap, not the resolution.
- [ ] The queue, map legend and detail note are axe-clean (no serious/critical) and have no horizontal overflow at 360 px.

## Core dependencies (out of scope)

- The scheduler owns sort order, preemption and the coverage caps; the UI displays its decisions and never re-sorts locally.
- Rasterization and the run/cell limits are engine authority; the map is a rendering of engine coverage.
- Cell addressing and hashing belong to the spatial engine; the UI consumes cell ids and does not invent coordinates.
