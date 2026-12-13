# Stage 5 - Economic threshold and treatment

Question: is `economicThresholdPressure` live, and does a rootworm treatment through a spray work order respect label/PHI/REI/buffer/calibration gates and charge 2,600 c/acre from state?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | threshold formula | `src/farmbench/engine/pests.ts:1022-1059` | source-verified | pass |
| Effective | live as the vertebrate floor | `src/farmbench/engine/wildlife.ts:322-339,524-525` | source-verified | pass |
| Exposed | spray work order tool | `src/farmbench/tools/registry-work-orders.ts:1790-2070` (`createSprayWorkOrder`) | source-verified | pass |
| Effective | product/inventory/label gates | `registry-work-orders.ts:1801-1866,1925-2070`; `src/farmbench/tools/work-order-label-checks.ts` per `lat.md/tool-domains.md:45` | source-verified | pass |
| Effective | stage tag cannot be caller-forged | `registry-work-orders.ts:1837-1858` | source-verified | pass |
| Economical | 2,600 c/acre is charged from state | `pests.ts:304-312` (`pestTreatmentChargeCents`) is billed for completed **weed** passes at `src/farmbench/engine/agronomy.ts:775-815`; no spray-order caller exists, so the spray ledger still uses catalog product price x rate + application | source-verified | **gap** - profile cost is advisory (WLD-CRW-L3) |

## Trace

`pestTreatmentDecision` uses `economicThresholdPressure` and `pestLossBand` to compare preventable loss with the profile's 2,600 c/acre cost. The threshold also serves as the vertebrate damage floor, so it is a live authority. Actual treatment is a spray work order: it requires a crop-protection product priced per L, positive rate, matching current growth stage, sprayer hygiene, inventory, label/PHI/REI/plant-back/buffer checks and an operator certification at activation. The ledger charge is the catalog product cost plus machinery/labour, not the profile's `treatmentCostCentsPerAcre`; a caller cannot set either efficacy or the profile cost (they are constants), but the advertised per-acre treatment figure does not reconcile to the charge.

## Verdict

Threshold/treatment: **partially functional** - gates are real, the profile cost is advisory.
