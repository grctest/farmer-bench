# Stage 2 - Elevator terms

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard
diversified farm", horizon 365 days. Runtime not re-probed.

## Trace

| Link | Symbol | Evidence |
|---|---|---|
| Sale tool | `sell_spot` ([[src/farmbench/tools/registry/markets-tool-sell-spot.ts]]) | source-verified |
| Standing price | [[src/farmbench/engine/market-system.ts#counterpartySalePriceCents]] (`market-system.ts:1320-1341`) called at `markets-tool-sell-spot.ts:267` | source-verified |
| Elevator block | `buyerStandingBlock(state, 'elevator')` at `markets-tool-sell-spot.ts:202` and `market-system.ts:1435` | source-verified |
| Sale record | [[src/farmbench/engine/buyer-standing.ts#recordBuyerSale]] -> `recordSaleReputation` | source-verified |
| Contact unification | [[src/farmbench/engine/buyer-standing.ts#buyerStandingKey]] maps the elevator-staff contact to the elevator key | source-verified |

## Assessment

- Effective: yes - the base price always comes from market state and is
  multiplied by `standing.priceMultiplier` (0.95..1.05), which blends
  counterparty reputation, delivery standing and the regulator compliance
  factor. A trusted buyer pays more; a blacklisted buyer is refused.
- Reachable: selling at the elevator raises the elevator score by +1/+2 per
  settled sale (`recordSaleReputation`, `reputation.ts:264-271`), so the
  persona can build standing with real sales.
- Terms at the elevator: the terms multiplier is not used by the elevator spot
  path (search found it only in processor, contract and readout paths), so
  "better terms" at the elevator is limited to price and admission. Noted as a
  partial gap in the persona's claim, not a defect.
- Durable: score is persisted state.
