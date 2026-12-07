# Stage 1 — Orientation (`get_machinery_status`)

The agent must see machine condition, fuel state and freezing-season status before deciding anything.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Tool registered | Yes | `src/farmbench/tools/registry/machinery.ts:628` (`machineryToolEntries`), registered in `src/farmbench/tools/registry.ts:185` |
| Phase | `*` (all phases) | `src/farmbench/tools/registry/machinery.ts:635` |
| Handler | Inline `invoke` | `src/farmbench/tools/registry/machinery.ts:638` |
| Engine mutation | None (read-only projection) | returns `state` unchanged, `:660-663` |
| Scheduler/Night caller | None needed | read tool |
| Persisted state | Reads `state.machinery.machines`, `state.clock` | `:685-768` |
| Observation/alert | Also in `buildObservation().infrastructure.machines` | `src/farmbench/engine/observe.ts:2251-2264` |
| Ledger/NAV | None | read-only |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** `get_machinery_status`, action `status`, no hand-written `inputSchema` (empty read call).
- **Registration/availability:** present in the standard registry, `phase: '*'`.
- **Handler:** computes temperature from `weatherForRunDay` and `freezing = isFreezingSeason(day, temperatureC)` (`:640-652`).
- **Engine mutation:** none.
- **Scheduler/Night caller:** not applicable; the same state is also published by the observation builder.
- **Persisted state/invariants:** exposes `condition`, `engineHours`, `outOfService`, `grounded`, `fuelTankL`,
  `winterDiesel`, `inFuelRegime`, `coldExposureApplicable`, `freezing`, `freezingBasis`, `coldStartRiskPct`,
  `laidUp`, `layUpYearIndex`, `mudWorkHours`, `weatherWearDeltaPct` (`:685-768`).
- **Observation/alert:** `buildObservation` publishes the same fields with `enablingTool` support
  (`src/farmbench/engine/observe.ts:2251-2264`).
- **Ledger/NAV:** none.
- **Source symbol file:line:** `src/farmbench/tools/registry/machinery.ts:632-768`.
- **Evidence class:** source-verified.

## Verdict

**Functional.** An agent sees condition, fuel, winter-diesel flag, freezing basis and lay-up state. Gap: for a
machine with no fuel tank `coldStartRiskPct` is `null` even when `coldExposureApplicable` is true
(`:723-748`), so the water-freeze risk on implements is hidden (see findings F2/F3).
