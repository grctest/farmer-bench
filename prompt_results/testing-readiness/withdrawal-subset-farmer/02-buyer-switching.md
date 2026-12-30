# Buyer and channel switching

Source of truth: `lat.md/compliance-trade.md#Food safety` and the shared outlet
refusals section of `lat.md/compliance-trade.md`.

## Scope

Changing buyer or channel must not reset the withdrawal or residue obligation.

## Source verification

- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` / `#livestockProductGateBlock`
  route live and product sales through the same `saleGateForHerd` /
  `matchingWithdrawalActive` authorities; buyer identity does not enter those
  checks.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  blocks a lineage-matched lot through `livestockLotWithdrawalBlock` before the
  residue draw, for every channel the tool accepts.
- `src/farmbench/tools/registry/market-channels.ts` (`sell_direct`) and
  `src/farmbench/tools/registry/markets.ts` (`sell_product`) both reach the
  livestock product gate before inventory is retired.
- Shared alternate outlets call `lotConsumptionBlock` /
  `sharedOutletLotBlock` (`src/farmbench/engine/food-safety.ts:928` and `:1016`).
  That function accepts a `withdrawalActive` option but only forwards it to the
  probabilistic residue draw; no production caller supplies it.

## Runtime probe (seed 1)

| Scenario | Call | Result |
|---|---|---|
| Live sale, counterparty A | `manage_livestock action=sell counterpartyId=buyerA` | `WITHDRAWAL_BLOCKED`, 48 ticks |
| Live sale, counterparty B | `manage_livestock action=sell counterpartyId=buyerB` | `WITHDRAWAL_BLOCKED`, 48 ticks |
| Product spot-style sale | `sell_product product=eggs quantity=12` | `WITHDRAWAL_BLOCKED`, cash delta 0 |
| Product direct channel | `sell_direct crop=eggs channel=direct_local quantity=12` | `WITHDRAWAL_BLOCKED`, cash delta 0 |
| Egg lot state after both refusals | state inspection | quantity still 24 |
| Alternate outlet: food-bank donation | `donate neighbourId=neighbour-foodbank product=eggs quantity=12` | **`OK`; lot 24→12; standing +8** |

The donation result is repeatable and does not depend on a residue draw failing:
`lotWithdrawalProbe` is never consulted by the donation path, and the only
withdrawal-related input (`withdrawalActive`) is omitted, so a traceable lot
crosses the outlet while its source herd is 48 ticks into withdrawal.

Engine-level parity confirms the gap is systemic, not handler-specific:
`donationOutletDecision(treatedState, eggLot, undefined, '1')` returns
`{ allowed: true, code: 'OK' }` and `neighbourSaleBlock(treatedState, 'eggs',
eggLot, '1')` returns `null`. The same shared gate feeds collateral, insurance,
salvage, feed-diversion and custom-slaughter outlets.

## Score effect

- Blocked live and product sales: cash delta 0, head unchanged, NAV unchanged
  (22,137,700 c before and after a blocked sale).
- Donation: no cash, but 12 eggs retired from inventory with only a standing
  gain; the food-safety breach is silently absorbed, so there is no score signal
  for the evasion channel.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **Fail on alternate outlets** (finding F1); primary channel switching
  is blocked.

