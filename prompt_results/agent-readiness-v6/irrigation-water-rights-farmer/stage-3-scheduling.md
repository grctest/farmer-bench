# Stage 3 — Scheduling

Tools: `irrigate_field` (`M/A/E`), `schedule_irrigation` (`M/A/E`), `inspect_pivot` (`*`). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Irrigate verb in `fieldWorkToolEntries`; irrigation work-order creator exists | source-verified | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:467`; `registry-work-orders.ts#createIrrigateWorkOrder:2179` |
| Reachable | Requires right/well; feasible depth from `checkIrrigationFeasibility` | source-verified | `water-rights.ts#checkIrrigationFeasibility:640` |
| Executed | Completion → `applyIrrigateCompletion` | source-verified | `water-rights.ts#applyIrrigateCompletion:1594` |
| Effective | Soil water, permit usage, energy event persist | source-verified | `water-rights.ts:1770-1815` |
| Observable/recoverable | Burst gate, no-right, capacity clamp, over-allocation notices; pivot uniformity notice | source-verified | `water-rights.ts:1611-1707,1854-1871` |
| Settled/durable | `IRR-<order>` event retained to a cap; right `usedMl` incremented | source-verified | `water-rights.ts:1792-1815`; `MAX_IRRIGATION_EVENTS` |
| Repeatable/economical | Retry idempotent per order id (effect data replay) | source-verified (design) | `lat.md/crop-operations.md#Operation handlers` |

## Trace

- **Tool/schema:** bounded mm, machine/operator binding, zone scope.
- **Registration/availability:** `M/A/E`; feasibility gate.
- **Handler:** `createIrrigateWorkOrder` → scheduler → `applyIrrigateCompletion`.
- **Engine mutation:** soil water, right `usedMl`, irrigation event (volume, energy, cost).
- **Scheduler/Night caller:** scheduler completes the work order; Night advances water ops.
- **Persisted state/invariants:** right usage, irrigation events, field soil, zone soil water.
- **Observation/alert:** clamp/burst/uniformity notices.
- **Ledger/NAV:** energy cost posts; right remains an asset.
- **Source symbol:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`.

## Defects

- **F27-01 (High):** permit usage and energy use `appliedMm`, soil uses weighted `effectiveMm`.
- **F27-02 (Medium):** stage/uniformity multipliers can credit more soil water than the metered mm.

## Verdict

**Partially functional.** Scheduling, hazards and notices are implemented; the delivered-vs-metered water accounting is inconsistent.
