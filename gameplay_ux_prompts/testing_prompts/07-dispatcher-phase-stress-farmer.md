# Dispatcher / phase-budget stress farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/07-dispatcher-phase-stress-farmer.md`. Focus: the Guided Farm experience of a very busy day - budgets, phase windows, locks, batches - staying legible instead of turning into opaque dead ends.

## Player fantasy

You are the farmer who tries to do everything in one day: every order, every desk, every call. The fantasy is *a busy day that still makes sense*: when the round budget runs out, when the Night locks the gates, when a batch fails, you always know what happened, what still works, and what to do next.

## Goals

- **Budgets are visible**: the round budget per phase is shown before it runs out, and a lock reports the phase it clears in.
- **The Night is honest**: a change at Night is refused with the phase reason, while reads, previews and phase-advance still work, and the screen says so.
- **Idempotency holds**: a reused call id with changed arguments is a conflict, not a stale replay, and a duplicate never double-posts.
- **Batches are all-or-nothing**: a failed batch rolls back its earlier calls and the ticket shows each row's fate.
- **Advancing is bounded**: a sleep request is clamped to the maximum transitions and is shown as clamped, and every phase still commits a snapshot and transcript.
- **Codes agree**: ok, queued, partial, rejected and error map consistently from the engine's code to the status the player sees.
- **The year still ends**: despite heavy volume, real work completes and the season finishes normally.

## Where it appears

- **Guided Farm:** the Farm summary's day strip (phase, rounds left), the Journal's call log, the Work orders queue, and the Day recap. The phase lock banner appears wherever a Night action is attempted.
- **Manual:** the raw tool forms with the round counter, the batch composer and the sleep/advance control - brief.
- **AI cockpit:** the per-phase call list, the budget usage, the batch transcript and the rejected codes - brief.

## Core loop

1. **Notice** the day strip: current phase, rounds remaining, and any lock.
2. **Choose** the next call, from a shortlist of what is still allowed in this phase.
3. **Confirm** it, or compose a batch with the expected outcome of each row.
4. **See** the outcome: applied, queued, partial or rejected, with the code and the budget drop.
5. **Plan** the remainder: what to defer to the next phase, or advance the phase and read the recap.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the day strip | Farm summary | - | phase, rounds left, lock state |
| Make a call | Any desk | tool, arguments | applied/queued/partial/rejected with a code |
| Attempt a Night mutation | Any mutating form | - | refused with the phase and the clearing phase |
| Read the phase rules | Lock banner | - | what still works at Night |
| Compose a batch | Batch composer | several calls | applied together, or all rolled back |
| Reuse a call id | Call log | id, new arguments | conflict, with the original call shown |
| Advance a phase | Day strip | - | the next phase, with a snapshot and transcript |
| Sleep to a day | Day strip | target day | clamped to the maximum transitions, then advance |

- **Control specificity:** the sleep control is a day number bounded by the maximum reachable day with the limit stated under it, the batch rows are reorderable rows each holding a tool select and its named arguments, and the call-id field in a replay is a picker from the call log - no JSON composer.
- **Bounds, units and defaults:** the sleep field defaults to the next phase, the batch is bounded by the rounds remaining, and every call row shows its round cost before it can be queued.
- **Picker over id:** reusing a call id starts from the call log's plain-word row, not from typing an id.

## Screens and panels

- **Day strip:** four phase chips (Morning, Midday, Evening, Night) with the current one lit, a rounds-remaining meter, and a lock icon with the clearing phase.
- **Call log:** each call as a row - tool in plain words, status chip, code, round cost, and a link to the receipt.
- **Batch composer:** rows you can reorder, each with a predicted outcome, and a single "send as one" button that warns of all-or-nothing.
- **Batch ticket:** each row reading applied or rolled back, the one failing reason, and the net effect (zero when rolled back).
- **Lock banner:** "Night settles the day. Changes reopen in Morning. Reads, previews and advancing still work." with a list.
- **Budget warning:** when two rounds remain, the strip turns to watch with the remaining work it blocks.
- **Day recap:** rounds used, calls by status, work completed, and anything deferred.
- **Empty state:** "No calls yet this phase. Rounds remaining: N."

## Feedback and consequences

- **Before commitment:** the call shows its round cost and whether it will fit; a batch shows the all-or-nothing warning.
- **After commitment:** the row settles with its status and code, and the rounds meter drops once.
- **Warnings:** budget running low, a phase about to end, an idempotency key already used.
- **Never hide:** a clamped sleep, a partial result, a deferred order, or a call that consumed a round but was rejected - each is in the log, and an unknown budget stays "unavailable", never zero.
- **In-dialog receipt:** a call or batch keeps its outcome in the dialog - each row's status, the one failing reason, the net effect, and the rounds spent - until dismissed, with the next valid action offered inside it.
- **Deal visible before commitment:** the confirm area shows the round cost, the rounds left after, and for a batch the all-or-nothing warning with each row's predicted outcome, so the budget picture is visible before the spend.

## Progression and unlocks

- **Day 1:** one call and one phase advance, with the day strip always visible.
- **Early:** the lock banner is taught by trying something at Night once.
- **Mid:** batches and idempotency, with a single failing row to show rollback.
- **Later:** heavy-volume days, sleep clamping, and reading the recap as a budgeting tool.
- **Across the year:** the pattern of rounds used per phase becomes a planning habit.

## Failure and recovery

- "Night is locked for changes. It reopens in Morning; reads and previews still work." -> the still-allowed list.
- "This batch failed at row 2. Rows 0 and 1 were rolled back; nothing was posted." -> the ticket.
- "This call id was already used with different arguments. The original result stands." -> both calls shown.
- "You asked to sleep to day 400; the furthest allowed is day 372. The advance stopped at 372." -> the clamped day.
- "Rounds remaining: 0. Work is deferred to the next phase; nothing was lost." -> the deferred list.
- Every refusal keeps the form and names the next valid action.

## Workers and automation

The crew and the queue share this budget: when rounds run out, assigned work is deferred, not dropped, and the queue shows what waits for which phase. Owner hours are spent as rounds too, so the player sees the cost of doing it themselves.

## Accessibility and comfort

- Keyboard path through the day strip, call log and batch composer; focus returns to the row after a rejection.
- Status is icon + text + color: applied, queued, partial, rejected, error.
- The rounds meter is numeric, not just a bar; phases are named, not just colored.
- Reduced motion: the phase chip changes instantly; no clock sweep.
- Codes are always paired with a plain sentence.
- Keyboard path through the day strip (phase chips are buttons), the call log rows and the batch composer's reorder controls; Escape closes the lock banner and the batch dialog and returns focus to the strip.
- At 360 px the day strip shows the phase name, rounds and lock on two lines rather than one, the batch composer rows stack their predicted outcome under the tool, and the batch ticket scrolls vertically only; axe reports no serious or critical violations.

## Player mental model and learnability

- **Prerequisites:** a day has phases, and each action costs something.
- **Likely misconception:** that advancing is free and unlimited. The correction: the strip shows rounds and the sleep clamp explains the bound.
- **First success:** hit the Night lock, read why, and advance to Morning to finish the work.
- **Teaching order:** rounds -> Night lock -> idempotency -> batch rollback -> sleep clamp -> codes.
- **Safe practice:** Practice mode; batches can be tried against previews, and advancing is always confirmed.

## Usability risks

- **A rejected call is mistaken for a lost action** - prevention: the log keeps the row and the code; recovery: the next valid action is one click.
- **A batch's partial state is assumed** - prevention: the ticket always shows every row and the net zero; recovery: the log links to each row.
- **The lock is read as a bug** - prevention: the banner names the phase and what still works; recovery: the advance button is right there.
- **A clamped sleep surprises the planner** - prevention: the maximum day is shown before the confirm; recovery: the recap states where it stopped.
- **The Night lock hides which actions are still allowed** - prevention: the banner lists the still-working reads and previews and keeps them enabled in the shortlist, never disabled without a reason; recovery: the advance button sits inside the banner.
- **A rejected call reads as a refunded round** - prevention: the row states "1 round spent, rejected" explicitly, and an unknown budget reads "unavailable"; recovery: the recap reconciles rounds used against the log.

## Emotional experience and pacing

- **Before:** momentum, a busy day ahead.
- **During:** focused triage as the budget narrows, with clear feedback on every attempt.
- **After:** satisfaction when the day reconciles; calm when work is deferred honestly.
- **Peak and ending:** the peak is the moment a full phase clears with the recap matching the log; the ending is a finished season with no uncommitted phase. Remove frustration: no dead end without a next step.

## Juice and feedback moments

- **Phase advances** (level 1): the phase chip steps and the new phase is named, no long animation; reduced motion: instant text change; sound: none.
- **Batch rolls back** (level 2): the applied rows un-settle in reverse and the net reads zero; reduced motion: final zero; sound: none.
- **Budget exhausts** (level 2): the meter settles at zero with the deferred list expanding; reduced motion: static list; sound: one low note, opt-in.
- **Day reconciles** (level 3): the recap totals align with the call log and a quiet check appears; reduced motion: static check; sound: a quiet chime, opt-in.

## Open questions

- How much of the round budget should a student see before it feels like a spreadsheet?
- Should the Night ever offer a read-only "review" screen, or is the recap enough?
- Is a clamped sleep better taught by showing the limit or by letting it stop and explaining?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The rounds remaining and any lock's clearing phase are always visible in the phase they apply.
- [ ] A Night mutation is refused with the phase reason, and what still works is listed.
- [ ] A reused call id with different arguments is a conflict, never a stale replay or a double post.
- [ ] A failed batch leaves no applied row and its ticket shows each row.
- [ ] A sleep request is clamped with the limit shown and the stop day reported.
- [ ] Every phase commits a snapshot and transcript even under heavy call volume.
- [ ] No raw tool name, JSON or bare call id appears in the call log or batch composer; each row reads in farm words with its arguments named.
- [ ] The rounds meter is a number, the sleep bound is stated before confirm, and an unpublished budget reads "unavailable", never zero.
- [ ] The round cost and post-call rounds are visible before the send, and the receipt shows the rounds spent with the outcome.
- [ ] A rejected row keeps its place in the log with its code and plain sentence, and an interaction test drives Night refusal -> advance -> completion.
- [ ] The day strip and batch dialog are keyboard-complete, 360 px overflow-free, and axe-clean.

## Core dependencies (out of scope)

- Round budgets, phase windows, locks and idempotency keys are dispatcher authority; the UI displays them.
- Batch transactionality and rollback are dispatcher behavior; the UI shows the ticket.
- Sleep parsing and the maximum end-day transitions are phase-controller authority; the UI shows the clamp.
- Result-code mapping is tool-layer authority; the UI never invents a status.
- Snapshot and transcript commits are persistence behavior; the UI reports whether they happened.
