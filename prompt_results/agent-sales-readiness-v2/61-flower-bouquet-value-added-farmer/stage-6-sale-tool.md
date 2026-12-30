# Stage 6 — Sale tool

## Objective

Is `sellFinishedGoodLot` exposed, reachable and posted to cash through the
dispatcher, and is `finishedGoodSaleGate` enforced on the live path?

## Evidence

**Evidence class:** `source-verified` + `runtime-probed`.

Probe commands (seed 1):

```sh
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe2.ts
```

Answers:

- `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts`, line 170) is
  module-private (not exported). It is reachable through the exposed
  `sell_product` tool (line 1372) when the product starts with `processed_`.
  It posts `sellSpotLot` into cash and records buyer standing through
  `recordBuyerSale(sale.state, 'elevator', sale.revenueCents)` (line 298).
- `finishedGoodSaleGate` is enforced on that live path (line 255), and also on
  `sell_direct` (line 916), `community.ts` (line 432), `markets-specialty.ts`
  (line 1007) and the limit-order sweep (`market-system.ts` line 1793).
- Observed: `sell_product {product: "processed_bouquet", quantity: 66.768}`
  returned `OK`, `priceCentsPerKg: 4200`, `revenueCents: 280426`, and posted
  +280,426 c to cash with a matching inventory debit.

Broken alternative outlet: `sell_direct` is advertised in the tool description
as accepting `Processed_*` finished goods and is the tool named by
`valueAddedAlerts` (`observe-alerts.ts` line 2625) and the observation's
`valueAdded.pending_expiry` alert, but every direct channel rejects a
`processed_bouquet` lot:

| Channel | Observed result |
|---|---|
| `florist_direct` | `UNIT_MISMATCH` (expected `bunch`, actual `kg`) |
| `direct_local` | `UNIT_MISMATCH` — "ornamental bunches cannot enter a non-flower channel" |
| `direct_csa` | `UNIT_MISMATCH` — "ornamental bunches cannot enter a non-flower channel" |

Cause: `florist_direct` declares `capacity_unit: "bunch"` while a finished
bouquet is booked in `kg`, and `sell_direct` runs an `isFlowerLot` guard that
treats the processed lot (it inherits `storageQuality.handlingClass = "ornamental"`)
as an ornamental bunch on non-flower channels. No direct channel's `crop_ids`
contains `processed_bouquet`.

So the exposed, working, posted path is `sell_product`; `sell_direct` is a dead
end for finished flowers despite being the surfaced enabling tool (F-01).

Source symbols inspected:

- `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (line 170)
- `src/farmbench/tools/registry/markets.ts#sell_product` (line 1372)
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` (line 499)
- `src/farmbench/tools/registry/market-channels.ts` unit/ornamental gates (lines 660–700, 916)
- `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` (line 667)
- `src/farmbench/engine/catalog/data/markets/markets.json` (`florist_direct`, `flower_cull`)

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed 1 (seed 2 identical)
- Outcome: **works via `sell_product`; `sell_direct` is dead for finished
  flowers** and is the wrong enabling tool named by observation/alert reads.

