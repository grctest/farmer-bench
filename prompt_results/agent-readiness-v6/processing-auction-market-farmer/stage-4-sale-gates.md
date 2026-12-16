# Stage 4 — Sale gates

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell` and `sell_product` enforce identical standstill, quarantine, withdrawal, deadstock and certificate rules with rollback?

## Trace

| Element | Value |
|---|---|
| Gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, codes `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool` |
| Herd scope | `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (1706) |
| Withdrawal | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` |
| Standstill | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` (1378), `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `#standstillStatus` |
| Certificate | `src/farmbench/engine/livestock-movements.ts#certificateForHerd` |
| Outlets | cull (`animal-care.ts`), auction/processor/sell (`depth`), `send_to_processing` (`markets`), `process_livestock`, `sell_product` (`registry-livestock-sales.ts#sellLivestockProduct`)
| Rollback | handlers return the original state on rejection; no cash or head removed
| Deadstock | refused; enabling text wrong (PA-4)
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass (except the deadstock hint); Settled pass; Repeatable pass.

## Note
The shared helper exists and I checked that each outlet calls the gate before cash/head removal; carcass/product paths retain their own acceptance rules (welfare, grade) on top of the shared gate.
