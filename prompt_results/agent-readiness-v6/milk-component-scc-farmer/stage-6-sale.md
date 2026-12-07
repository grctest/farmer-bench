# Stage 6 - Sale

Does `manage_livestock action=collect product=milk unit=kg`, raw-lot minting and `sell_product product=milk` share withdrawal/SCC/temperature parity with no caller overrides, correct spoilage, cash and processor acceptance?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Collect is a husbandry action; `sellLivestockProduct` is registered (`src/farmbench/tools/livestock/registry-livestock-sales.ts`). |
| Reachable | Pass | Requires a dairy herd, product units and an open sale gate. |
| Executed | Pass | Collect draws product units and mints a `LIV-...` lot (`registry-livestock.ts:1758`); sale settles it. |
| Effective | Pass | Sale reads settled lot SCC/components (`settledMilkPricingFromLots`) and the head-weighted tank temperature (`registry-livestock-sales.ts:819-864`). |
| Observable/recoverable | Pass | Blocks return `WITHDRAWAL_BLOCKED`, `SCC_DUMPED`, `COOLER_FAILURE` with `enablingTool` (`:865-887`). |
| Settled/durable | Pass | One pricing pass at settlement; collection is ledger-neutral (`registry-livestock.ts:1736-1750`). |
| Repeatable | Pass | Unique lot ids; repeat collect/sale cycles. |

## Trace

- Public tool/action: `manage_livestock action=collect product=milk unit=kg`; `sell_product product=milk`.
- Registration/availability: livestock groups.
- Handler: collection path; `sellLivestockProduct`.
- Engine mutation: product units, inventory lot, ledger, cash.
- Scheduler/Night caller: SCC and tank updated on Night.
- Persisted state/invariants: lot SCC/components, herd tank/SCC, unique lot id.
- Observation/alert: sale blocks.
- Ledger/NAV: milk settlement posting.
- Source symbols: `src/farmbench/engine/dairy-operations.ts#milkOutletBlock`, `#milkAndBlock`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- Evidence class: source-verified.

## Notes

Caller override keys (`grade`, `sccOverride`, `priceCents`, ...) are listed in `MILK_OUTLET_OVERRIDE_KEYS` and echoed as ignored (`dairy-operations.ts:719-729`). Threshold drift: the sale/collect gate dumps at SCC 400 (thousand cells/ml) while `milkSccDiscountFactor` rejects only at 750k cells/ml (`calibrated-livestock.ts:226`), so the pricing rejection branch is unreachable through the gate (MC-03).
