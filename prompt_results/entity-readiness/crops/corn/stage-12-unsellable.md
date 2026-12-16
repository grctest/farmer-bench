# Stage 12 - Unsellable and failed output

Verdict: **fully functional**. Evidence class: source-verified (no runtime probe).

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | refusal codes and disposal paths are registered |
| Reachable | pass | quality/contamination/hold paths reachable from state |
| Executed | pass | sale paths refuse before cash moves |
| Effective | pass | a refused lot pays zero and carries a disposal cost |
| Observable | pass | reason, enabling tool and next action disclosed |
| Settled | pass | once-keyed write-off; no double sale |
| Repeatable | pass | retry after drying/cleaning works |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Hard refusal code | `src/farmbench/engine/market-sale-paths.ts#CROP_QUALITY_REFUSED_CODE` | source-verified |
| Refused lot zero payable | `src/farmbench/engine/market-sale-paths.ts#refusedSaleDisposal` | source-verified |
| Contract fallback factor 0.8 | `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | source-verified |
| Failed IP lot price | `src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents` | source-verified |
| Graded lot cannot be re-graded for a compounded premium | `src/farmbench/engine/postharvest.ts#processHarvestLot` | source-verified |
| Residue/withdrawal holds | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | source-verified |
| Invariants guard persisted lots | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |

## Findings

None open at this stage beyond CR-01 provenance.
