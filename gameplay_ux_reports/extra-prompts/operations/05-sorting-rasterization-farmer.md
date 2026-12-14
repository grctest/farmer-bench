# Sorting-rasterization - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/05-sorting-rasterization-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the farm map and a per-machine resume list exist, and the engine already sorts the queue deterministically and rasterizes coverage with an honest permille fallback, but no queue board, why-this-order popover, pause banner or coverage overlay reaches the player.

## What the prompt asks for

- A Queue board of ranked job rows - priority chip, enterprise tag, created day, status - with the active row pinned first.
- A "Why this order?" popover that answers in plain language ("Priority 5. Created day 12 - earlier than #44 on day 13. Same priority, so older wins.").
- Priority set at order creation, with a preview of the new rank before a change commits.
- Pausing an active order with a reason: the machine is released, and the job keeps its place and progress, with a "Resume when free" path.
- A field map whose worked overlay equals the worked prefix after every advance - recomputed, never appended or double-counted - with worked versus passed-over visible.
- A coverage legend and an exact percentage beside the drawing, plus a "Map simplified - over 512 coverage runs. Progress 62% is exact." note when the cap forces the permille fallback.
- Honest unavailable states: "not available" rather than a guessed percentage or a blank map.
- A Manual scheduler inspector (queue list, priorities, mask statistics, cell-resolution control) and a brief AI dispatch log.
- Teaching the idea that a queue is a rule, not a mood: every rank has a stated tie-break.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Queue board with ranked rows | no | partial | partial | `workOrders` is untyped on the wire (`protocol.ts:1201`); Manual lists raw items (`PlayScreen.tsx:561-563`); ranking exists only inside the machine dossier (`machine-dossier.ts:471,500-506`) |
| Explain an order's rank | no | no | no | `resumeStep` prints only "queued behind N orders" (`machine-dossier.ts:512-544`); no priority/age/id comparison is ever shown |
| Priority at creation | no | no | partial | `start_work_order` schema carries no priority (`registry/scheduler.ts:340-370`); `reorder_work_order` is a specialist tool (`registry/scheduler.ts:534-580`) |
| Pause keeps place, progress, reason | partial | partial | partial | `pause_work_order` exists (`registry/scheduler.ts:440-485`); paused rows appear only in a machine's "Repair & resume" list (`equipment-desk.tsx:1040-1078`) |
| Machine released on pause | no | no | no | No UI shows a released binding; `resumeStep` describes the status but not the hold |
| Worked-prefix overlay on the map | no | no | no | `FarmBoard` fills by crop and labels acres only (`farm-board.tsx:216-299`), legend "area = acres · colour = crop" (`farm-board.tsx:316-319`); layout is an acres treemap (`map-layout.ts:103`) |
| Exact percentage beside the map | no | no | no | `progressPct` is on the wire (`observe.ts:1651-1689`) but no component renders it |
| Bounded detail with a fallback note | no | no | no | Caps live engine-side (`work-orders.ts:881-901`); the note goes to the effect stream, not the player |
| Manual inspector / cell resolution | no | partial | partial | `get_action_capacity` is a specialist read (`registry/scheduler.ts:192-330`), reachable via "More tools"; no mask stats or resolution control |
| Dispatch log for the cockpit | no | no | no | No UI reads `pausedOrders`, `boundMachines` or `resumeTelemetry` from the capacity readout |
| Honest unavailable state | partial | partial | partial | `explainCode` explains only a fixed code list and otherwise title-cases the code (`language.ts:32-38`) |

Legend: yes = a player-facing surface exists; partial = only raw data or a specialist tool; no = nothing in the UI.

## Gaps

- `src/_astro/src/components/game/` has no queue component at all. The only ordering logic in the client is `compareQueue` inside `machine-dossier.ts:500-506`, and it is scoped to one selected machine in the Equipment desk.
- The scheduler's real order is `compareWorkOrderUrgency` - priority desc, due day, created tick, id (`scheduler/work-orders.ts:1494-1510`) - and `sortWorkOrders` adds enterprise round-robin inside a priority bucket (`scheduler/work-orders.ts:1512-1560`). The UI never shows either rule, so a jump in the line looks arbitrary.
- The pause reason, held machine and resume step exist in `WorkOrderState` (`scheduler/work-orders.ts:422-510`) but there is no pause banner and no "Resume when free" verb anywhere in Guided Farm.
- The map is a crop-colored treemap: no zone outline, no worked texture, no percentage, no text alternative like "62% worked, 3 zones, detail simplified".
- Coverage rasterization (`rasterizeOrderCoverage`, `scheduler/work-orders.ts:1012-1045`) and the permille fallback (`permilleBandsForProgress`, `:1121`) are engine-only. The player cannot see which path produced a number, and the fallback note is never surfaced.
- `get_zone_detail` paginates 25 cells at a time (`registry/observability.ts:1226-1300`) and is buried in the tool index; it is not a map.

## Proposed UX

- **Queue board (Guided Farm, one panel above the chores):** numbered rows "#1 WO-31 · harvest · Field F-12 · priority 5 · day 12 · working", active row pinned and marked with a hammer icon plus the word "Working". Each row is a button opening a row drawer.
- **Why this order? popover:** "Priority 5 beats #44's priority 3. If priorities tie, the older order goes first; if age ties, the lower id wins." The compared order ids are shown side by side, and the phrasing matches `compareWorkOrderUrgency` exactly.
- **Priority control:** a stepper on the new-order dialog ("Priority 3 - runs after #31 and #44") with a preview of the resulting rank; a row-level "Change priority" verb uses `reorder_work_order` and previews "moves from #3 to #1".
- **Pause banner:** "Order #31 paused - the harvest needed the combine. Progress 62% kept, combine released." with "Resume when free" and "Change condition" buttons; the banner persists until the order resumes or is cancelled.
- **Field map overlay:** on the existing farm map, worked cells in a hatched texture, unworked in the field's crop tint, zone boundaries outlined; a legend row "hatched = worked · tint = crop · outline = zone" and "62% worked (exact)" beside it.
- **Coverage detail note:** on the order card, "Map simplified - over 512 coverage runs. Progress 62% is exact." with a "Details" disclosure showing runs, cells and cell size.
- **Empty states:** "The queue is empty. Create an order from a field to start the line." and "This field has no coverage yet."
- Primary flow: notice the ranked line and the map -> open a row -> read why it ranks there -> pause or reprioritize after a preview -> watch the row move and the map redraw -> read the settled percentage.
- **Manual inspector:** a compact Queue section in the Equipment desk with the full list, priority column, mask statistics (runs, cells, cell size, fallback flag) and a cell-size select; no new page.
- **AI cockpit:** a one-line dispatch log per pass: "Pass 2: sorted 7 orders; #31 preempted #44 (priority 5 > 3); mask cells 12 480 (band fallback)". No motion.

## Data and server needs

- Type `workOrders` in `protocol.ts:1201` with the published `WorkOrderObservation` fields (`observe.ts:1651-1689`) plus `queuePosition`, `pausedDays`, `overdueDays`, `machineHoldDaysLeft` if the engine can publish them.
- Project a `capacity` block into `TurnContext` from `get_action_capacity`'s existing data (`registry/scheduler.ts:192-330`) so the desk does not need a raw tool call; include `queued`, `active`, `boundMachines`, `schedulableMachines`, `pausedOrders[].predictedClearTick`.
- Publish a coverage summary per order: `{progressPct, zones, runs, cells, cellM, fallbackReason}`. The engine already computes all of it in `rasterizeOrderCoverage`/`advanceWorkOrder`; this is a projection, not new math.
- Route `WORK_ORDER_MASK_FALLBACK` (`scheduler/work-orders.ts:901`) and `WORK_ORDER_MASK_FALLBACK_NOTE` into a notice or `yesterday` activity entry so the note has a real source.
- Keep the scheduler authoritative: the UI must render the server's order and never re-sort locally; `redactSeeds` stays as is.

## Accessibility

- Queue rank is text ("#3"), not position alone; the active row uses an icon plus the word "Working".
- The map gets a text alternative: "62% worked, 3 zones, detail simplified", and the percentage is readable without the SVG.
- Worked versus unworked uses texture plus outline plus legend, never hue alone; the crop tint stays distinguishable in grayscale.
- Keyboard: the queue is an ordered list, arrow keys move, Enter opens the row, Escape closes the popover and returns focus to the row.
- Numbers use tabular figures with units ("62%", "512 runs", "10 m cells"); reduced motion makes the overlay jump to its final state and the banner appear without sliding.

## Player mental model and learnability

- **Prerequisites:** the student knows jobs compete for the same machines and that a machine can only do one job at a time.
- **Likely misconception:** "The map looks coarser, so my progress is wrong." The legend separates the exact percentage from the simplified drawing, and the note names the run cap.
- **First success:** asking why an order is next and getting an answer that matches the row data (priority, age, id).
- **Teaching order:** queue rank -> why this order -> pause banner -> map legend -> coverage note -> manual inspector.
- **Safe practice:** Practice mode; pausing and reprioritizing are reversible, and the map is a read-only view.

## Usability risks

- **An order jumps the line with no explanation** - prevention: every row has a why-popover and the tie-break is stated; recovery: the popover shows the two compared orders and their fields.
- **Preemption loses progress or the machine** - prevention: the banner states what was kept and what was released; recovery: resume keeps the same order id and progress.
- **The map doubles a cell or appends instead of recomputing** - prevention: the overlay is redrawn from total progress each advance (engine guarantee, `work-orders.ts:1008-1011`); recovery: "Report this map" keeps the order id and pass number.
- **Trust risk - the fallback looks resolution-driven** - prevention: the note names the cap that caused it; recovery: the detail drawer shows runs, cells and resolution side by side.

## Emotional experience and pacing

- **Before:** curiosity - the line is busy and the day is moving.
- **During:** clarity while reading ranks and watching the map fill; no suspicion that the queue is arbitrary.
- **After:** fairness - even the paused job feels treated well.
- **Peak and ending:** the peak is a well-explained jump or a fully worked map; the ending is the day's dispatch summary in the recap. Remove the feeling of "the game is cheating my queue".

## Juice and feedback moments

- **Dispatch pass** (level 1): the active row advances one step and the machine chip moves to it; reduced motion: instant row update; sound: none.
- **Map fills a zone** (level 2): the worked texture sweeps to the zone edge and the percentage ticks to its settled value; reduced motion: final texture and number; sound: a soft brush, opt-in.
- **Preemption** (level 2): the paused row keeps its badge while the machine chip visibly reattaches to the urgent job; reduced motion: chips swap in place; sound: a short priority blip, opt-in.

## Open questions

- Should students be able to edit priority after creation, or only at creation?
- What is the right default cell resolution for a readable map on a classroom screen?
- Should the why-popover compare two orders side by side, or explain one rank at a time?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Queue order is deterministic and explainable: priority first, then due day, then created tick, then id - matching the engine.
- [ ] A preempted order is paused with its reason shown, keeps its progress, and releases the machine.
- [ ] The coverage overlay equals the worked prefix after every advance - no appended or doubled cells.
- [ ] When a coverage cap forces the permille fallback, the note names the cap and the percentage stays exact.
- [ ] When the grid is unavailable, the map shows an honest unavailable state instead of a blank or corrupt drawing.

## Core dependencies (out of scope)

- The scheduler owns sort order, preemption and the coverage caps (`scheduler/index.ts`, `scheduler/work-orders.ts`); the UI displays its decisions and never re-sorts locally.
- Rasterization and the run/cell limits are engine authority; the map is a rendering of engine coverage, not a second computation.
- Cell addressing and hashing belong to the spatial engine (`engine/spatial/coverage.ts`); the UI consumes cell ids and does not invent coordinates.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/components/game/` has no queue component at all. The only ordering logic in the client is `compareQueue` inside `machine-dossier.ts:500-506`, and it is scoped to one selected machine in the Equipment desk.
  - The scheduler's real order is `compareWorkOrderUrgency` - priority desc, due day, created tick, id (`scheduler/work-orders.ts:1494-1510`) - and `sortWorkOrders` adds enterprise round-robin inside a priority bucket (`scheduler/work-orders.ts:1512-1560`). The UI never shows either rule, so a jump in the line looks arbitrary.
  - The pause reason, held machine and resume step exist in `WorkOrderState` (`scheduler/work-orders.ts:422-510`) but there is no pause banner and no "Resume when free" verb anywhere in Guided Farm.
  - The map is a crop-colored treemap: no zone outline, no worked texture, no percentage, no text alternative like "62% worked, 3 zones, detail simplified".
  - Coverage rasterization (`rasterizeOrderCoverage`, `scheduler/work-orders.ts:1012-1045`) and the permille fallback (`permilleBandsForProgress`, `:1121`) are engine-only. The player cannot see which path produced a number, and the fallback note is never surfaced.
  - `get_zone_detail` paginates 25 cells at a time (`registry/observability.ts:1226-1300`) and is buried in the tool index; it is not a map.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
