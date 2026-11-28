# Stage 1 — Orientation (Fully functional)

`get_advanced_reproduction_status`, `get_herd_status` and `get_genetics` disclose protocol state, pending AI and transfers.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_advanced_reproduction_status`, `get_herd_status`, `get_genetics` registered |
| Reachable | Pass | source-verified | livestock domain; `availableToolsForState` `registry.ts:714` |
| Observable | Pass | source-verified | `advancedReproductionAlerts` (`advanced-reproduction.ts:430-456`) and status projection |

## Trace

`advancedReproductionAlerts` reports timed AI due/overdue per herd (`advanced-reproduction.ts:448-451`); `get_genetics` exposes breedable status and replacement pressure (`registry-livestock-depth.ts:713-759`). Protocol records carry `{protocolId,aiYearIndex,aiDay,completed,succeeded}`. No orientation gap found.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Alerts observable | source-verified | `advanced-reproduction.ts#advancedReproductionAlerts:430` |
| Genetics/herd status observable | source-verified | `registry-livestock-depth.ts:713-759` |

No open findings. No runtime probe.
