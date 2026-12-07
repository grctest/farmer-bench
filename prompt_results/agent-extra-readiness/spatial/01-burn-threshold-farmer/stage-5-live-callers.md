# Stage 5: Live callers

Find every live caller of `burnFactorsForSoil` and `spatialNutrientSprayThresholdTable`.

Verdict: **Partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | Both exported. |
| Reachable | `burnFactorsForSoil` yes; table no | Table has no caller. |
| Executed | `burnFactorsForSoil` yes | Per agronomy tick. |
| Effective | Yes for burn math; no for table | — |
| Observable/recoverable | n/a | — |
| Settled/durable | Yes | Quality accumulates to `qDay`. |
| Repeatable/economical | Yes | Pure. |

## Per-stage trace

| Helper | Callers | Live? |
| --- | --- | --- |
| `burnFactorsForSoil` | `crop-nutrients.ts:287`; `spatial/kernels.ts:155`; self `:395` | Yes |
| `spatialNutrientSprayThresholdTable` | none (doc mention `:7` only) | No |
| `qDayForCell` | none | No |
| `qDayRollup` | `grid-tick.ts:996` | Yes |
| `applyFertilizerToZones` | `crop-zone-commit.ts:699` | Yes |
| `applySprayToZones` | `crop-zone-commit.ts:730` | Yes |
| `applyManureToZones` | `crop-zone-commit.ts:123`; `:625` path | Yes |
| `sprayDamageForDeposit` | `spatial-nutrients-spray-health.ts:741`; `crop-operations.ts:1116` | Yes |
| `bufferMaskBlocked` | none | No |
| `spreadPestZoneToZone` | `crop-zone-commit.ts:998,1007` | Yes |

- Source symbol: `spatial-nutrients-spray-health.ts` exports.
- Evidence class: source-verified via `grep` over `src/farmbench`.

The burn factor is genuinely live in both the scalar and grid paths. The threshold table and `qDayForCell` are published but unreferenced, so they cannot govern behaviour.
