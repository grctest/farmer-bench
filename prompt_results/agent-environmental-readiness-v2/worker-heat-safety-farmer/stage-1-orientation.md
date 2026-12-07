# Stage 1 - Orientation

Question: does `get_safety_status` expose certifications, coverage, incidents and the enabling tools?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Tool exists and is registered | Yes | `src/farmbench/tools/registry/observe.ts:1444-1501` | source-verified |
| Required certifications | Yes, all four | `src/farmbench/tools/registry/observe.ts:1481`; `src/farmbench/engine/safety.ts:61-66` | source-verified |
| Per-worker certification coverage | Yes | `src/farmbench/tools/registry/observe.ts:1482-1488` | source-verified |
| PPE coverage | Yes, lines + allocated + eligible workers | `src/farmbench/tools/registry/observe.ts:1457-1475`; `src/farmbench/engine/labour-compliance.ts:216-235` | source-verified |
| Incident count | Present but incomplete: reads `state.safety.incidents`, which only `recordSafetyIncident` writes | `src/farmbench/tools/registry/observe.ts:1454-1456,1473`; `src/farmbench/engine/safety.ts:171,215` | source-verified |
| Night-rolled injuries included in that count | No | `src/farmbench/engine/labor-system.ts:1093` writes `labour.injuries`, not `safety.incidents` | source-verified |
| Heat factor | Yes, from regional `weatherForRunDay` | `src/farmbench/tools/registry/observe.ts:1463-1468,1476` | source-verified |
| Strain exposure | Yes, but from scheduled `shiftHours` | `src/farmbench/engine/safety-system.ts:42-67` | source-verified |
| Enabling tools | Only `buy_ppe` | `src/farmbench/tools/registry/observe.ts:1480` | source-verified |
| Inspection due / next action | Not in status (alert exists elsewhere) | `src/farmbench/engine/observe-alerts.ts:826-831`; `src/farmbench/engine/safety.ts:249-271` | source-verified |

## Per-stage trace

- **Tool / schema:** `get_safety_status`, action `get_safety`, phase `*` (`src/farmbench/tools/registry/observe.ts:1447-1452`).
- **Registration / availability:** `observeToolEntries` (`src/farmbench/tools/registry/observe.ts:1444`).
- **Handler:** inline `invoke` (`src/farmbench/tools/registry/observe.ts:1453-1500`).
- **Engine mutation:** none (read-only).
- **Scheduler / Night caller:** not applicable; the Night injury roll is described in stage 2.
- **Persisted state / invariants:** reads `state.safety`, `state.labour.workers`, `state.extendedSystems.labourCompliance.ppe`.
- **Observation / alert:** `recentNotices` filters safety/regulatory codes (`:1489-1497`); the inspection alert is separate (`src/farmbench/engine/observe-alerts.ts:826-831`).
- **Ledger / NAV:** none.
- **Source symbol:** `observeToolEntries` (`src/farmbench/tools/registry/observe.ts`), `heatInjuryFactor` (`src/farmbench/engine/safety-system.ts:73`), `workerStrainExposure` (`:42`).
- **Evidence class:** source-verified.

## What works

The agent can see the four required certifications, which workers hold them, PPE lines with quantities and how many are actually allocated, the current heat factor, a per-worker strain estimate and recent safety notices. `enablingTool: 'buy_ppe'` points at the cheapest mitigation.

## What is broken or missing

1. **The incident count hides the main injury path.** Injuries rolled in the Night pass increment `labour.injuries` and post comp claims, but never `state.safety.incidents`, so `hazards` under-reports exactly the heat/strain events this lens cares about.
2. **Only one enabling tool is named.** Certification exams (`manage_workforce`), the spray/activation gates (`activate_work_order`) and the due safety inspection are not surfaced from status even when they are the blocking action.
3. **Strain exposure is not the Night input.** Status uses `worker.shiftHours`, while the roll uses capped actual hours worked (`src/farmbench/engine/labor-system.ts:781-788`), so an overtime hand looks safer in status than at night.
4. **Heat factor uses regional weather.** No field microclimate is applied (`weatherForRunDay` at `observe.ts:1463`), while fields carry profiles (`src/farmbench/engine/weather.ts:901-913`).

## Fixes

- Count rolled injuries into the surfaced incident total, or publish both `recordedIncidents` and `nightInjuryEvents`.
- Compute `enablingTool` from state: `manage_workforce` when a required cert is missing, `buy_ppe` when PPE is the binding factor, the inspection tool when `safetyInspectionDue` is true.
- Use the same capped actual hours as the Night roll for `strainExposure`.
- Use `weatherForField` with the field/worker location profile for the heat readout.
