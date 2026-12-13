# Stage 5 - Economic threshold and treatment

Question: is `economicThresholdPressure` live, and does white mould treatment respect label/PHI/REI/buffer/calibration gates and charge 2,800 c/acre from state?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | threshold formula | `src/farmbench/engine/pests.ts:1022-1059` | source-verified | pass |
| Effective | live as the vertebrate floor | `src/farmbench/engine/wildlife.ts:322-339,524-525` | source-verified | pass |
| Exposed | spray work order tool | `src/farmbench/tools/registry-work-orders.ts:1790-2070` | source-verified | pass |
| Effective | label/PHI/REI/buffer/calibration gates | `registry-work-orders.ts:1801-1866,1925-2070`; `src/farmbench/tools/work-order-label-checks.ts` | source-verified | pass |
| Effective | stage tag cannot be caller-forged | `registry-work-orders.ts:1837-1858` | source-verified | pass |
| Timely | flowering-window alert | `src/farmbench/engine/pests.ts:1250-1291` | source-verified | **fail** - no soybean entry (WLD-WM-M1) |
| Economical | 2,800 c/acre is charged from state | `pests.ts:304-312` is billed for completed **weed** passes at `src/farmbench/engine/agronomy.ts:775-815`; no spray-order caller exists, so the spray ledger uses catalog + application | source-verified | **gap** (WLD-WM-L3) |

## Trace

`pestTreatmentDecision` compares the white mould loss band to the 2,800 c/acre profile cost. Actual treatment is a spray work order with the usual product/rate/stage/hygiene/inventory/label gates. `CROP_SPRAY_WINDOWS` publishes dry bean, barley and potato but not soybean, so `cropSprayWindowAlert` can never open a white-mould window even though its stage gate (flowering/grain_fill) is exactly what a window would express. The profile cost is not the ledger charge.

## Verdict

Threshold/treatment: **partially functional**.
