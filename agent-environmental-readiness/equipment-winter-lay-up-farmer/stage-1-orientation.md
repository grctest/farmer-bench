# Stage 1 — Orientation

Before storing anything, the agent must see which machines are idle, their condition/fuel grade, and whether a lay-up has already been applied. The fleet read itself is healthy, but the lay-up seam is invisible: `laidUp` is not returned by any tool, `buildObservation` has no machinery view, and no alert announces an approaching freeze or an unstored machine. [[lat.md/tool-catalog#Machinery and labor]] [[lat.md/machinery-labor#Machinery, labor, and stores#Machinery wear]]

## What works

- `get_machinery_status` is registered at `src/farmbench/tools/registry/machinery.ts:148` inside `machineryToolEntries` (`:144`) and returns a per-machine view with `machineId`, `equipmentId`, `condition`, `engineHours`, `outOfService`, `hoursUntilService`, `maintenanceScheduled`, `grounded`, `delivered`, `fuelTankL`, `fuelCapacityL`, `winterDiesel`, `calibrationDays`, attachment/header ids, plus an eight-week contractor quote table (`:185-216`). This is a real read of live state, and it is phase `*`.
- The helper symbols a lay-up agent would use are real: `machineGrounded`, `machineHoursUntilService`, `machineDelivered` are imported from `src/farmbench/engine/machinery.ts` into the tool module (`registry/machinery.ts:18-32`) and used at `:198-204`.
- `get_observation` / `buildObservation` (`src/farmbench/engine/observe.ts:667`) gives day/phase/date, cash and NAV (`:1208-1246`), fields (`:672-707`), work orders (`:858-880`), the capped notice list (`:1006-1021`), alerts (`:885-973`), deadlines (`:975-1005`), and action capacity (`:1111-1119`). [[lat.md/tools#Observations]]
- The provider-facing argument surface exists for the read: `src/farmbench/tools/input-schema-fallbacks.json` has a `tools.get_machinery_status` entry, and `src/farmbench/tools/input-schema-fallbacks.ts:11-13` loads it as `TOOL_ARG_KEYS_BY_NAME`. [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **No lay-up status anywhere.** `get_machinery_status` stops at `:216` and never returns `laidUp`, `layUpYearIndex`, or `layUpDay` — even though those fields exist in `src/farmbench/engine/state/land-state.ts:71-80` and are written at `machinery-system.ts:844-846`. An agent cannot tell whether a machine is already stored, when it was stored, or whether it survived winter.
- **`buildObservation` has no machinery view.** The returned object at `observe.ts:1208-1338` has `fields`, `herds`, `capacity`, `contractor`, `readiness` and many seams, but no `machinery` key; the alert assembly at `:936-969` has ~30 sources and none is a machinery/lay-up source. Orientation must fall back to a separate tool call with no prompt-level nudge.
- **No freeze or storage alert.** `namedDeadlines` (`observe.ts:1687-1929`) covers contracts, insurance, filings, leases, payroll, safety, power, tax — but no freezing-season or lay-up deadline. `noticeEnablingTool` (`:2165-2179`) maps `MACHINE_BREAKDOWN`, `ELEVATOR_REJECTED`, etc., but not `MACHINE_LAID_UP`, so even the emitted lay-up notice carries no next action.
- **The fuel-grade signal is incomplete.** `winterDiesel` is readable (`registry/machinery.ts:212`), but starting machines carry no fuel-tank state, so the flag is absent until the agent refuels (see [[agent-environmental-readiness/cold-start-machinery-farmer]]). The agent cannot observe a cold-storage risk on a fresh farm.
- **No CLI/storage report.** [[lat.md/cli-and-operations#Command surface]] documents catalog/run/season/play/replay/archive commands; none exposes a machinery lay-up status view beyond the generic tool.

## How to fix

- Extend `get_machinery_status` (`registry/machinery.ts:190-216`) with `laidUp`, `layUpYearIndex`, `layUpDay`, `odometerKm`, and a `storageStatus` enum (`stored` / `unstored` / `not_due` / `overdue`).
- Add a `machinery` slice and `layUpAlerts()`/`freezeAlerts()` to `buildObservation` (`observe.ts:1208-1338`, alert list `:936-969`), including a `get_freeze_status` and `lay_up_machine` enabling hint.
- Add `MACHINE_LAID_UP` and `FUEL_GELLING_RISK` cases to `noticeEnablingTool` (`observe.ts:2165-2179`).

## Evidence

Source-verified: `src/farmbench/tools/registry/machinery.ts:144,148,185-216`; `src/farmbench/engine/state/land-state.ts:71-80`; `src/farmbench/engine/machinery-system.ts:844-846`; `src/farmbench/engine/observe.ts:42,667,672-707,858-880,936-969,1006-1021,1111-1119,1208-1338,1687-1929,2165-2179`; `src/farmbench/tools/input-schema-fallbacks.ts:11-13` and `input-schema-fallbacks.json` (`tools.get_machinery_status`). Runtime dispatcher probe unavailable (environment EIO / no `bun`), see folder README.
