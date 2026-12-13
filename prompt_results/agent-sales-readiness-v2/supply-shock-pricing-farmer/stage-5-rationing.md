# Stage 5 - Rationing

Question: does `rationedSupplyQuantity` constrain availability, and does that reach a purchase or sale decision?

## Verdict

Partly functional. Rationing reaches real orders and deliveries (with cash refunds), but the persisted stock it is supposed to exhaust is never depleted, so scarcity cannot compound.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Function | `supply-shocks.ts#rationedSupplyQuantity` (205-235) | source-verified | Pass |
| Tightest cap | `supplyShockRationingPct` (141-156) takes the minimum across active shocks | source-verified | Pass |
| Substitute recovery | 50% of the shortfall when substitutes exist (published) | source-verified | Pass |
| Applied to a new order | `input-market.ts:734-738` | source-verified | Pass |
| Applied to quotes | `market-input-quote.ts:150` | source-verified | Pass |
| Applied to pending deliveries | `revalidateSupplyShockExposure` (435-530): quantity reduced, prepaid amount reduced, cash refund posted | source-verified | Pass |
| Rationing notice | `SUPPLY_SHOCK_ORDER_RATIONED` / `FUEL_RATIONED` (510-527) | source-verified | Pass |
| Stock depletion | `state.extendedSystems.inputMarket.stock` is read (`input-market.ts:676`, `market-input-quote.ts:140-144`) but never written | source-verified | **Gap - SS-3** |
| `inputMarket.reputation` field | Declared (`state/types.ts:324-327`) but never read | source-verified | **Gap - SS-6** |
| Severity scales the cap | Ignored (141-156) | source-verified | **Gap - SS-2** |

## Trace

When a shock starts, already-paid input and fuel deliveries are re-rationed: the scheduled quantity and prepaid amount are cut proportionally, the difference is refunded from `prepaid_expenses` back to cash, and a notice names the reason; new orders and quotes apply the same cap. The persisted `inputMarket.stock` scalar, however, is only read - no order path writes a reduced value - so a repeated run of large orders always sees the same stock and the scarcity never compounds. The `inputMarket.reputation` field is likewise dead now that standing lives in the reputation graph.

## Findings

- **SS-3 (Medium)** - persisted input stock is never depleted.
- **SS-6 (Low)** - dead `inputMarket.reputation` field.
- **SS-2 (Medium)** - severity ignored.

See [findings-and-fixes.md](./findings-and-fixes.md).
