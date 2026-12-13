# Stage 5 - Economic threshold and treatment

Question: is `economicThresholdPressure` live, and does aphid treatment respect label/PHI/REI/buffer/calibration gates and charge 2,200 c/acre from state?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | threshold formula | `src/farmbench/engine/pests.ts:1022-1059` | source-verified | pass |
| Effective | live as the vertebrate floor | `src/farmbench/engine/wildlife.ts:322-339,524-525` | source-verified | pass |
| Exposed | spray work order tool | `src/farmbench/tools/registry-work-orders.ts:1790-2070` | source-verified | pass |
| Effective | label/PHI/REI/buffer/calibration gates | `registry-work-orders.ts:1801-1866,1925-2070`; `src/farmbench/tools/work-order-label-checks.ts` | source-verified | pass |
| Effective | stage tag cannot be caller-forged | `registry-work-orders.ts:1837-1858` | source-verified | pass |
| Economical | 2,200 c/acre is charged from state | `pests.ts:304-312` is billed for completed **weed** passes at `src/farmbench/engine/agronomy.ts:775-815`; no spray-order caller exists, so the spray ledger uses catalog product + application | source-verified | **gap** (WLD-SBA-L3) |

## Trace

`pestTreatmentDecision` compares the aphid loss band to the 2,200 c/acre profile cost and the threshold is also the vertebrate damage floor. Actual treatment is a spray work order with product/rate/stage/hygiene/inventory/label gates and an operator certification at activation. The profile cost is not the ledger charge, so the advertised per-acre economics do not reconcile to cash.

## Verdict

Threshold/treatment: **partially functional** - real gates, advisory profile cost.
