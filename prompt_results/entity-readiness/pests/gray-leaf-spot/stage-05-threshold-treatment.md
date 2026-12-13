# Stage 5 - Economic threshold and treatment

Question: is `economicThresholdPressure` live, and does gray leaf spot treatment respect label/PHI/REI/buffer/calibration gates and charge 3,000 c/acre from state?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | threshold formula | `src/farmbench/engine/pests.ts:1022-1059` | source-verified | pass |
| Effective | live as the vertebrate floor | `src/farmbench/engine/wildlife.ts:322-339,524-525` | source-verified | pass |
| Exposed | spray work order tool | `src/farmbench/tools/registry-work-orders.ts:1790-2070` | source-verified | pass |
| Effective | label/PHI/REI/buffer/calibration gates | `registry-work-orders.ts:1801-1866,1925-2070`; `src/farmbench/tools/work-order-label-checks.ts` | source-verified | pass |
| Effective | stage tag cannot be caller-forged | `registry-work-orders.ts:1837-1858` | source-verified | pass |
| Economical | 3,000 c/acre is charged from state | `pests.ts:304-312` is billed for completed **weed** passes at `src/farmbench/engine/agronomy.ts:775-815`; no spray-order caller exists, so the spray ledger uses catalog product + application | source-verified | **gap** (WLD-GLS-L4) |

## Trace

`pestTreatmentDecision` compares the disease loss band to the 3,000 c/acre profile cost. Actual treatment is a spray work order with the usual product/rate/stage/hygiene/inventory/label gates. The profile cost is advisory and does not reconcile to the ledger charge. There is no corn spray-window entry, so the only pressure-driven nudge is the threshold alert from a scouting record (stage 9).

## Verdict

Threshold/treatment: **partially functional** - real gates, advisory cost, no window alert.
