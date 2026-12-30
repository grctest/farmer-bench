# Stage 12 — Unsellable and failed output

## What the source does

- **Hard gates**: the 16% severe-moisture gate (`elevator.ts#severeMoistureGate`)
  forces `sample` and zero payable at the elevator; DON at/above the reject risk
  or sprout damage to sample grade is resolved in
  `market-sale-paths.ts#settledLotPriceCents` (a `sample` lot always settles at
  the engine quote, no premium/floor). A lot with no market quote or a
  `null`-price/cover crop returns `unsellableCropRefusal` and disposal guidance
  rather than cash.
- **Fallback / reconditioning**: `winter_wheat` is in `CONTRACT_DISCOUNTED_CROPS`
  but **not** `CONTRACT_SALE_STRICT_CROPS`, so `contractSaleMode` returns
  `spot_fallback` (0.8×) rather than `no_contract` refusal. Drying/reconditioning
  is available through `dry_batch` (`drying.ts#estimateDrying`) and aeration.
  Feed/manure diversion paths exist through the product/sale layers; there is no
  cash mint for a refused lot.
- **No phantom output**: a stand that never reaches harvest has no `harvest_crop`
  completion, so `crop-completion-harvest.ts` never runs and no grain or straw
  lot is minted; the stand persists (unharvested) into the next season and the
  unharvested carryover marker is applied by field-history instead.
- **Invariants**: `state/invariants.ts#assertStateInvariants` (plus the harvest
  summary invariant) rejects duplicate lots, unknown fields, negative values and
  a non-reconciling `netCents`; the single-writer combine-loss stamp stops
  double charging; a lot subject to a lien must be released before sale
  (`lienSaleGuard`), and residue-test/traceability holds gate sale.
- **Contract quality failure**: a delivered lot that fails quality is graded down
  by `settledLotPriceCents`/`elevator.ts#buildSettlementTicket` (not silently
  paid the contract premium), and the ticket reconciliation check flags a
  mismatch.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| 16% severe gate and sample forcing | `elevator.ts#severeMoistureGate`, `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Contract fallback 0.8, no hard gate for wheat | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`, `#contractSaleMode`, `#CONTRACT_FALLBACK_FACTOR` | source-verified |
| Unsellable → refusal, not cash | `market-sale-paths.ts#settledLotPriceCents` (`unsellableCropRefusal`), `refusedSaleDisposal` | source-verified |
| No phantom lot from failed harvest | `crop-completion-harvest.ts#applyHarvestCompletion` (only on completion); `field-history.ts` unharvested marker | source-verified |
| Invariants and lien gates | `state/invariants.ts#assertStateInvariants`; `lienSaleGuard` in `markets.ts` | source-verified |

## Findings

No new finding. The fallback for an unsigned wheat lot is the 0.8× spot factor
(not a hard stop), and a `sample` lot still sells at the engine quote rather
than minting a premium.

## Regression scenarios

- Positive: a 16.5% moisture wheat lot returns `sample` and a lower cash return
  than 13% US No. 1; an unsigned contract lot settles at 0.8× spot; a never-
  harvested stand at Day 730 leaves no grain/straw lot in inventory.
- Negative: a `sample` lot cannot be "upgraded" by a caller-supplied grade; a
  liened lot is refused `SALE_REQUIRES_LIEN_RELEASE` until released.

