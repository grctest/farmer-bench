# Stage 3 - Components

Do fat/protein derivation, Class III bases, component premiums/penalties and grade thresholds feed lot value and cash?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `deriveMilkComponents`, `milkComponentPricing`, `milkSettlementValueCents` are exported (`src/farmbench/engine/dairy-operations.ts`). |
| Reachable | Pass | Called at collection (`src/farmbench/tools/livestock/registry-livestock.ts:1705-1715`) and at sale settlement. |
| Executed | Pass | Pricing consumes persisted herd SCC/mastitis and worker skill (`registry-livestock.ts:1710-1715`). |
| Effective | Pass | Component multiplier and SCC discount feed `netMultiplier` (`dairy-operations.ts:1116-1131`). |
| Observable/recoverable | Pass | Status exposes components and discounts. |
| Settled/durable | Pass | Applied once at settlement; collection books a ledger-neutral lot (`registry-livestock.ts:1736-1750`). |
| Repeatable | Pass | Recomputed per lot. |

## Trace

- Public tool/action: `manage_livestock action=collect product=milk unit=kg`; `sell_product product=milk`.
- Registration/availability: livestock handler and sale tools.
- Handler: collection and `sellLivestockProduct`.
- Engine mutation: milk lot value at settlement.
- Scheduler/Night caller: herd SCC updated on Night.
- Persisted state/invariants: lot SCC/components, herd SCC.
- Observation/alert: dairy status.
- Ledger/NAV: milk sale posting.
- Source symbols: `#deriveMilkComponents`, `#milkComponentPricing`, `#milkSccDiscountFactor`, `#milkSettlementValueCents`, `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY`, `#woodLactationYieldLbPerDay`, `#sccPriceAdjustmentCentsPerCwt`.
- Evidence class: source-verified.

## Notes

Worker skill reaches realized price through `workerSkillFactor(state, boundMilker)` (MC-02 resolved). Legacy calibrated helpers remain readable; `sccPriceAdjustmentCentsPerCwt` is the live pricing input inside `milkSccDiscountFactor`.
