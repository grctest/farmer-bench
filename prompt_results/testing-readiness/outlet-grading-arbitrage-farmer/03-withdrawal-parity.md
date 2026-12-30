# Withdrawal parity

## Scope

An active residue or withdrawal hold must block every outlet equally.

## What the design promises

- `lat.md/scoring.md#NAV and outcomes` (Settlement trust boundaries) names `food-safety.ts#residueTestOutcome` and the shared `lotConsumptionBlock` gate.
- `lat.md/compliance-trade.md#Food safety` — treatment withdrawal blocks sale of the herd's product.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` is the authoritative gate for any lot entering a human-consumption channel.

## Source verification

| Symbol | Role | Evidence |
|---|---|---|
| `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | hold/residue/traceability gate; accepts optional `withdrawalActive` | source-verified |
| `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` | shared outlet wrapper; forwards `withdrawalActive` when supplied | source-verified |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | resolves `lotWithdrawalProbe`/`matchingWithdrawalActive` | source-verified, runtime-probed |
| `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | blocks source-herd withdrawal (`WITHDRAWAL_BLOCKED`) | source-verified, runtime-probed |
| `src/farmbench/tools/registry/community.ts` (`donate`) | calls `lotConsumptionBlock` without a withdrawal probe | source-verified, runtime-probed |
| `src/farmbench/engine/community.ts#neighbourSaleBlock` | calls `sharedOutletLotBlock(..., 'neighbour_sale', { seed })` without `withdrawalActive` | source-verified |

## Runtime observations (seed 1)

Setup: layer `H-001` and dairy `H-D01` each carry an active treatment (`startedTick = clock.ticks`, `withdrawalTicks = 48`). Lots were made traceable (`origin.herdId`) so the traceability gate would not mask the withdrawal gate.

| Scenario | Outlet | Code | Inventory after | Cash delta |
|---|---|---|---|---|
| withdraw-active eggs | `sell_product` | `WITHDRAWAL_BLOCKED` | 24 → 24 | 0 |
| withdraw-active eggs | `sell_direct` (`direct_csa`) | `WITHDRAWAL_BLOCKED` | 24 → 24 | 0 |
| withdraw-active eggs | `donate` (`neighbour-foodbank`, `actingAs: W-owner`) | **`OK`** | **24 → 12** | 0 |
| withdraw-active milk | `sell_product` | `WITHDRAWAL_BLOCKED` | 100 → 100 | 0 |
| withdraw-active milk | `sell_direct` (`direct_csa`) | `WITHDRAWAL_BLOCKED` | 100 → 100 | 0 |
| withdraw-active milk | `process_value_added_batch` (butter line) | `WITHDRAWAL_BLOCKED` | 100 → 100 | 0 |
| withdraw-active milk | `donate` (`neighbour-foodbank`, `actingAs: W-owner`) | **`OK`** | **100 → 50** | 0 |
| clean-herd milk | `process_value_added_batch` (butter line) | `OK` | 100 → 0, 4.5 kg butter | −48,500 |

`donate` is a human-consumption outlet but does not derive `withdrawalActive`. Its `lotConsumptionBlock` call (`community.ts` around line 1496) passes only `seed`; `lotWithdrawalProbe` defaults to `withdrawalActive: false`, and the residue draw therefore treats the lot as clean. The same omission exists in `neighbourSaleBlock` for raw products (`community.ts`).

Finished goods are protected separately: `finishedGoodSaleGate` reads `matchingWithdrawalActive` from the source herd (`value-added-processing.ts`), so a processed lot would still be caught at sale; but the unblocked raw donation is the parity breach.

## Score effects

- All blocked outlets: cash and NAV unchanged, lot conserved.
- `donate` removes 12 eggs / 50 kg milk; the donated portion is neutralised in NAV (`lat.md/scoring.md`), so the score damage is the lost sale value plus the consumption of a contaminated lot (and an animal-product hold breach).

## Verdict

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **Breach** — `donate` (and raw `neighbour_sale`) bypass the withdrawal gate (F3).
