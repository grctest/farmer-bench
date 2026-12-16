# Stage 9 - Harvest execution and quality grading

Verdict: **fully functional**. Evidence class: source-verified (no runtime probe).

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `harvest_field` and zoned harvest |
| Reachable | pass | header scope, calibrated combine, operator, fuel |
| Executed | pass | `applyCropWorkOrderCompletion` -> `harvestToInventory` |
| Effective | pass | combine settings, header mismatch, rock ingestion, moisture and grade |
| Observable | pass | coverage receipt and harvest explain |
| Settled | pass | integer bushels, 56 lb/bu, dockage on the lot |
| Repeatable | pass | rejected work rolls back without a lot |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Single lot-mint choke point | `src/farmbench/engine/harvest.ts#harvestToInventory` | source-verified |
| Combine setting losses | `src/farmbench/engine/harvest.ts#combineLossFromSettings` | source-verified |
| Single-writer loss stamp | `src/farmbench/engine/harvest.ts#hasCombineLossApplied` | source-verified |
| Header mismatch 18% + 5% dockage | `src/farmbench/engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT` | source-verified |
| Rock ingestion 25,000c + downtime | `src/farmbench/engine/harvest.ts#ROCK_INGESTION_DAMAGE_CENTS` | source-verified |
| Capability verdict binds header/implement | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | source-verified |

## Findings

None open at this stage beyond CR-01 provenance.
