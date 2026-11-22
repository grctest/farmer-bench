# Stage 2 — Deadline

The persona's clock must know when the close-out window closes. **The deadline is real and correctly dated, but it is only computed on demand and never tracked, surfaced, or warned.** The pure helper gives the right answer; the agent is never shown it.

## What works

- `WINTERISATION_DEADLINE_DAY = 280` is a real frozen constant (`src/farmbench/engine/water-rights.ts:534`), distinct from the separate machine-winterisation helper `winterisationDue` (`calibration.ts:156-165`).
- `winterisationStatus` (`water-rights.ts:547-563`) returns `{ winterised, overdue, dueDay }`. `overdue = !winterised && day > WINTERISATION_DEADLINE_DAY` (`:560`) — strict `>` means the system is *not* overdue on the deadline day itself, only from day 281 onward. `dueDay` is always 280 (`:561`).
- The year-scoped stamp is correct: a system is winterised when `winterisedYearIndex > yearIndex`, or the same year with `winterisedDay <= day` (`:553-557`). `winterisedYearIndex` / `winterisedDay` live on the field seam (`src/farmbench/engine/state/field-state.ts:153-154`), so status survives within the year and resets next year as intended.
- The work-order creation tool computes status on invocation and returns `dueDay`, an `overdue` warning string (`winterisation_overdue:complete_before_the_next_freeze`) and `alreadyWinterised` in its result data (`src/farmbench/tools/registry-work-orders.ts:1327-1348`). An agent that calls the tool learns the deadline even if it was not otherwise told.
- Calendar math is unambiguous: the crop year is March-first (`src/farmbench/core/calendar.ts:9-11`) and `calendarDateFromRunDay` (`:56-67`) maps run day 280 to **5 December**, day 276 to 1 December. The long-horizon deadline machinery (`NAMED_DEADLINE_HORIZON_DAYS`, `daysUntilYearDay`) already exists for other domains (`observe.ts:50,1684-1710`).

## What is broken or missing for an AI agent

- **F-01 (shared) — the deadline never reaches the agent's observation.** `buildObservation` has no winterisation deadline: `deadlines` is obligations + scheduled + `namedDeadlines` + RMA cutoff (`observe.ts:975-1000`), and `namedDeadlines` never mentions winterisation (`observe.ts:1687-1760`). `get_water_status` and `manage_water_ops status` carry no `dueDay`/`overdue` field (`tools/registry/water.ts:45-89`; `tools/registry/water-operations.ts:136-163`).
- Overdue is **computed, never persisted**: `winterisationStatus` is a pure function called in two places (work-order creation at `registry-work-orders.ts:1327`, Night tick at `agronomy.ts:659`). No field ever stores `overdue=true`, so an agent cannot query "am I late?" without the work-order tool, and there is no escalation as day 280 approaches.
- The only warning text is returned *by the action tool*, i.e. discovered only when the agent already decided to act. A neglectful agent gets no prompt-level nudge before the freeze.
- **Dead helper:** `winterisationDue(winterised, coldSnap)` (`calibration.ts:156-165`) duplicates a slice of this logic, is re-exported publicly (`public/engine.ts:908`, `public/engine-core.ts:13`) but has no production caller — a second, unused definition of "is winterisation due" that can drift from the live `overdue` rule.
- No test-visible deadline in the phase prompt: `providers/prompt.ts` cheat-sheet covers activation, harvest and sale arguments ([[lat.md/providers#Prompt module]]), not winterisation, so a text-only caller must discover the tool description to learn the date.

## How to fix

- Add a named deadline per irrigated field from `namedDeadlines` (`observe.ts:1687-1710`) with `id: 'winterisation:<fieldId>'`, `dueDay: WINTERISATION_DEADLINE_DAY`, `daysUntil: daysUntilYearDay(...)`, `enablingTool: 'winterise_irrigation'`, and include it in `Observation.deadlines` (`:975-1000,599`).
- Persist a bounded per-field winterisation view (`winterised`, `overdue`, `dueDay`, `winterisedDay`) in observation and echo it from `get_water_status` / `manage_water_ops status`.
- Emit a high-severity alert at day 270 ("close-out window opens in 10 days") and again at day 281 if still un-winterised, with `enablingTool: 'winterise_irrigation'`.
- Delete `winterisationDue` from `calibration.ts:156-165` and its two public re-exports, or make it call `winterisationStatus` so there is one definition of the deadline.

## Evidence

Source-verified: `water-rights.ts:534,547-563`; `state/field-state.ts:153-154`; `registry-work-orders.ts:1327-1348`; `calendar.ts:9-11,56-67`; `observe.ts:50,599,975-1000,1687-1710`; `tools/registry/water.ts:45-89`; `tools/registry/water-operations.ts:136-163`; `calibration.ts:156-165`; `public/engine.ts:908`; `public/engine-core.ts:13`. Runtime probe unavailable (environment EIO), see folder README.
