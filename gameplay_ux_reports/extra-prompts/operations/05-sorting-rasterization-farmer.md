# Sorting and rasterization - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/05-sorting-rasterization-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the ranked queue, the why-this-order disclosure, the fairness summary and an exact-percentage coverage receipt exist, but there is no preemption banner, no priority or pause verb on the queue surface, and no worked-cell map to trust or to fall back from.

## What the prompt asks for

- An explainable order: any player can ask "why is this job next?" and read priority, then age, then id.
- A fair preemption: a paused job keeps its place, its progress and its reason, and the machine is visibly released.
- A truthful field map: worked cells equal the worked prefix, recomputed each advance, never appended twice.
- Bounded detail: when coverage is too large to draw, the map falls back with a plain note while the percentage stays exact.
- Stewardship: the player can tell a field that was worked from one that was only passed over.
- Learning: the queue is taught as a rule, not a mood.
- Priority at creation is bounded, defaulted and previewed as a rank; pause uses a reason picker, not free text.
- Previews and receipts: rank move, machine released, progress kept, before a jump is committed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ranked queue rows | partial | partial | no | `work-orders-desk.tsx:293-356` renders the queued orders with a rank number, priority chip and wait ticks |
| Explain an order's rank | yes | yes | no | "Why this order?" disclosure, `work-orders-desk.tsx:330-351` |
| Fairness / starvation explainer | partial | partial | no | `work-orders-desk.tsx:320-329` and `:358-382`; threshold falls back to the words "the published threshold" |
| Pin the active order on top | no | no | no | `queueRows` filters to `status === 'queued'`, `work-orders-desk.tsx:77-90` |
| Pause / resume from the row | no | partial | no | Generic specialist forms only; no row verb in `work-orders-desk.tsx:384-456` |
| Preemption banner with reason | no | no | no | No paused-by-preemption banner exists; `pausedReason` is a bare warning span, `work-orders-desk.tsx:137-139` |
| Priority at creation | partial | partial | no | Not a curated field on the start actions, `action-catalog.ts:169-307`; `reorder_work_order` exists as a tool |
| Exact coverage percentage | yes | yes | no | `coverage-receipt.tsx:270-283` labels the engine value "exact" |
| Map detail / fallback note | yes | yes | no | `coverage-receipt.tsx:89-116`, `:129-149`, `:294-316`; `WORK_ORDER_MASK_FALLBACK` notices are listed |
| Worked-cell field map | no | no | no | Only a text strip band overlay, `field-desk.tsx:867-953`; no worked-versus-unworked mask |
| Zone / strip distribution | yes | yes | no | Zone board and strip overlay, `field-desk.tsx:725-1031` |
| Cell-resolution control | no | no | no | Grid LOD is engine-owned and read-only in `grid-telemetry.tsx:315-360` |
| Dispatch log with sorted order and preemptions | no | no | partial | Journal witness rows only, `GameScreen.tsx:545-570` |

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

## Gaps

- **Queue rank does not match the documented rule.** `queueRows` sorts by priority, then due day, then id (`work-orders-desk.tsx:77-90`), while the paused/resume ranking is priority, then age, then id (`carry-over.ts:507-515`). The why-popover honestly says the scheduler comparator is not published (`work-orders-desk.tsx:334-341`), which admits the list is a mirror, not the answer.
- **The active row is missing.** The queue excludes active and paused work orders, so the player cannot see the job holding the machine, let alone a preemption that displaced it.
- **A pause is a dead end on the desk.** The paused/overdue rail shows id, status, bumps, window and TTL (`work-orders-desk.tsx:384-456`) but no Resume, Cancel, History or condition control; those exist only as generic tool forms.
- **No preemption receipt.** Nothing states "order #31 paused - the harvest needed the combine; progress kept; machine released". The engine records a paused reason (`scheduler/index.ts:1713-1735`) but the UI does not pair it with the machine.
- **The map is not a map.** The strip overlay is a proportional bar with band text (`field-desk.tsx:901-943`); worked cells, unworked texture and a legend are absent, so the player cannot audit the worked prefix.
- **Fallback is shown, resolution is not.** `coverage-receipt.tsx:294-298` correctly says cell size is not a fallback cause, but there is no detail drawer showing runs, cells and resolution side by side, and no resolution control.
- **Unavailable coverage can read as a blank.** `progressPct` is required by `WorkOrderView` (`protocol.ts:4110`), so a missing engine percentage has no honest "not available" path in the receipt.

## Proposed UX

- **Queue board header.** "Line · 4 waiting · next dispatch: harvest field 3" plus a legend chip "rank = priority, then wait, then id". The active order is pinned in a separate "On the machine" row above the queue, with its machine and crew chips.
- **Ranked row.** `#3` in tabular text, operation, enterprise tag, priority chip, "waiting 6 ticks", due day and status. A single row action menu holds "Why this order?", "Pause", "Change priority" and "Details".
- **Why this order? popover.** A sentence plus a small comparison table: this order versus the one directly ahead, each row priority, created day, wait ticks, id, and the winning reason highlighted.
- **Pause flow.** Reason picker from the engine's paused kinds (`weather`, `operator`, `zone_blocked`, `carry-over.ts:275-333`), then a confirm block: "Machine combine 1 released · progress 62% kept · rank #3 held". The receipt stays in the dialog with "Resume when free" and "Done".
- **Field map.** A cell-free but honest zone map: one row per zone, worked share as a filled bar, a texture hatch for the unworked remainder and a legend. The exact percentage sits beside it as the authoritative number.
- **Fallback state.** "Map simplified - 1,204 coverage runs over the 512 run cap. Progress 62% is exact." with a Details disclosure listing runs, cells, resolution and the cap that fired.
- **Unavailable state.** "The map isn't available for this order. Progress 62% is the engine's worked share and the order keeps working." Never an empty bar.
- **Manual inspector.** A compact table of queue position, priority, wait, due day, coverage runs, cells and resolution, with a resolution select only if the grid exposes it; otherwise a read-only "resolution is set by the engine at 5 m".

## Data and server needs

- `WorkOrderView` already carries `progressPct`, `pausedReason`, `createdTick`, `fairness`, `zoneProgress`, `committedZones`, `doneAcres`, `coverageRuns` and `coverageNote` (`protocol.ts:4110-4152`); reuse them rather than re-deriving.
- Add a server-computed `queuePosition` and `queueExplanation` from the scheduler's own comparator, so the UI never re-sorts (`work-orders-desk.tsx:72-76` admits it cannot).
- Add `preemptedByOrderId`, `machineId`, `machineReleased` and `rankHeld` to the paused projection so the banner and receipt can name the deal.
- `coverageNote` already publishes `mapState`, `reason` and `capValue`; add `cellM`, `cells` and `runs` to the same bounded note for the detail drawer.
- Expose the coverage cell mask, or a bounded per-zone worked share, in `spatial.fields`; the engine rasterizes exactly the worked prefix (`scheduler/work-orders.ts:1020-1043`).
- Keep the raw mask out of the player wire; the Elysia redaction should send counts and bounded strips only.

## Accessibility

- Rank is text (`#3`), not position alone; the active row carries an icon and the words "on the machine".
- The map legend and percentage are reachable without the graphic; the percentage is plain text, never a bar-only value.
- Worked versus unworked uses hatch plus outline, not hue alone.
- The queue is a list with arrow-key navigation, Enter for details and Escape returning focus to the same row.
- Pause and priority dialogs trap focus, announce the receipt with `aria-live`, and return focus to the row.
- Reduced motion: the rank reorder and the pause banner appear in place; no slide, no count-up that changes the settled number.
- At 360 px the rank, enterprise and status share one line and the age wraps below; the queue and detail note never scroll horizontally; every row action is a 44 px target.
- Numbers use tabular figures with units: "6 ticks", "62%", "day 12".

## Player mental model and learnability

- **Prerequisites:** the student knows jobs compete for the same machines and crew hours.
- **Likely misconception:** "A lower rank means the game forgot me." The why-popover and the fairness note explain that a starvation threshold can dispatch an order ahead of priority.
- **First success:** asking why an order is next and getting an answer that matches the row's own chips.
- **Teaching order:** rank number -> why this order -> active-order pin -> pause banner -> map legend -> fallback note.
- **Safe practice:** Practice mode; pause and priority changes are reversible on the queue, and the receipt says so.

## Usability risks

- **An order jumps the line with no explanation** - prevention: every rank has a why-popover and a stable published tie-break; recovery: the popover compares the two orders.
- **Preemption loses progress or the machine** - prevention: the pause preview states machine released, progress kept and rank held; recovery: resume keeps the same order id and percentage.
- **Trust risk - the map looks coarser so the progress looks wrong** - prevention: the legend separates the exact percentage from the simplified drawing and names the cap; recovery: the detail drawer shows runs, cells and resolution side by side.
- **A missing percentage reads as zero** - prevention: unavailable coverage renders "not available", never 0% or an empty bar; recovery: the work log still states the completed acres.
- **A paused row looks disabled for no reason** - prevention: the row carries the pause reason and the resume window; recovery: "Resume when free" restores the row with the same id.

## Emotional experience and pacing

- **Before:** curiosity - the line is busy and the day is moving.
- **During:** clarity while reading ranks and watching the map fill; no suspicion that the queue is arbitrary.
- **After:** fairness - even the paused job feels treated well, and the day's dispatch summary closes the loop.
- **Peak and ending:** the peak is a well-explained jump or a zone filling to its settled percentage; the ending is a quiet dispatch receipt. Remove the feeling of "the game is cheating my queue".

## Juice and feedback moments

- **Dispatch pass** (level 1): the active row advances one step and the machine chip reattaches; reduced motion: instant row update; sound: none.
- **Map fills a zone** (level 2): the worked share sweeps to the zone edge and the percentage ticks to its settled value; reduced motion: final fill and number; sound: a soft brush, opt-in.
- **Preemption** (level 2): the paused row keeps its rank badge while the machine chip visibly moves to the urgent job; reduced motion: chips swap in place; sound: a short priority blip, opt-in.

## Open questions

- Should priority be editable after creation, or only at creation and through a deliberate reorder?
- Is the right map for a classroom a zone-share bar, a strip row map, or a full cell mask with LOD?
- Should the why-popover compare two orders side by side, or explain one rank at a time?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Queue order is deterministic and explainable: priority first, then wait/age, then id, computed server-side.
- [ ] The active order is visible with its machine and crew, and a preemption shows a banner naming the reason, machine released and progress kept.
- [ ] A paused order can be resumed, cancelled or reprioritized from its row, and each ends in a receipt inside the dialog.
- [ ] The coverage percentage is exact and labelled; a simplified or unavailable map never changes it and never renders as 0%.
- [ ] A fallback note names the cap that fired, and the detail drawer shows runs, cells and resolution.
- [ ] No raw order id, tool name or JSON appears on a player surface; ids live in hover titles or the details disclosure.
- [ ] Priority is bounded, whole-numbered, defaulted, and the resulting rank is previewed beside the field.
- [ ] The queue, map legend and detail note are axe-clean (no serious/critical) and have no horizontal overflow at 360 px.

## Core dependencies (out of scope)

- The scheduler owns sort order, preemption and coverage caps; the UI must display its decisions and never re-sort locally.
- Rasterization, run/cell limits and cell addressing are engine authority; the map is a rendering of engine coverage.
- The grid LOD ladder and the coverage mask resolution are engine properties, not a UI setting.
