# Stage 10 — Profit, invariants and repeatability

**Result: Not verifiable.** Gates: **E/R/X/F/O/S pass by source inspection; P
not verified.** No fixed-seed 365-day dispatcher run was executed (no operator
authorization), so runtime success, terminal state and second-season replay
are not claimed.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Order price is catalog-derived; deposit 10%; delivery mints lot; seed expense posts once; stand yield uses bunch ceiling and population factor | `input-market.ts#placeInputOrder`, `#deliverDueInputOrders`; `crop-completion.ts#applyPlantCompletion`; `economics.ts` | source-verified |
| Bunch yield basis: `cut_flowers` 12,000 bunch/ac, `sunflower_flowers` 5,400 bunch/ac; sale channels enforce bunch units and reject bushel-only outlets | `catalog/data/crops/*_flowers.json`; `engine/flower-contract.ts#FLOWER_SALE_UNIT`, `#FLOWER_YIELD_UNIT`; `engine/market-sale-paths.ts#bushelOnlyLotBlock`; `lat.md/flowers.md#Markets and settlement` | source-verified |
| Ledger invariants and NAV survive ticks/year boundary: `assertStateInvariants` runs each tick; `computeNav`/`scoreFarmRun` read ledger balances | `engine/state/invariants.ts#assertStateInvariants`; `engine/scoring.ts#computeNav` (1032), `#scoreFarmRun` (1305–1313); `engine/ledger.ts#assertLedgerBalanced` | source-verified |
| Work-order ids, lot ids and consumption seam use high-water/persisted keys, so a second cycle does not reuse ids or double-consume | `scheduler/work-orders.ts#allocateWorkOrderId`; `input-market.ts#consumeSeedInventoryForPlantOrder`; `input-market.ts#mintOrderedSeedLot` (lot key from PO id) | source-verified |
| Flower cut-cycle and harvest summaries replay across the year boundary | `engine/phenology.ts#flowerCutCycleForYear`; `engine/crop-zones.ts#assertFlowerCutRolloverReplay`; `lat.md/flowers.md#Repeat-cut lifecycle` | source-verified |
| No fixed-seed flower-seed run in evidence; committed reference artifacts are dated and not proof of today's source | `CHANGELOG.md` (reference/regeneration notes); `lat.md/finance.md#Probe evidence stays opt-in`, `lat.md/finance.md` line 91 `assertProbeAuthorized` | committed-artifact |
| All flower economics provenance is `estimate`/`low` | `catalog/data/crops/cut_flowers.json#provenance`, `sunflower_flowers.json`; `catalog/data/products/seed.json#provenance`; `economics.ts#provenanceGaps` | source-verified |

## Reconciliation that source evidence supports (no runtime claim)

For a hypothetical acre of each flower crop, using the catalog seed SKU:

| Step | `cut_flowers` | `sunflower_flowers` |
|---|---|---|
| Seed needed at catalog rate | 45,000 seeds | 18,000 seeds |
| Order cash (8c / 12c per seed) | 360,000c | 216,000c |
| Deposit reported (10%) | 36,000c | 21,600c |
| Delivery lot value | 360,000c | 216,000c |
| Seed expense posted once at plant | 360,000c | 216,000c |
| Yield ceiling (bunch/ac) | 12,000 | 5,400 |
| Gross revenue at base price | 7,800,000c | 4,860,000c |
| Seed cost share | 4.62% | 4.44% |

A plug-tray route has no valid plant step: `plug-cut_flowers` at 45c/cell ×
50 cells/tray × 900 trays/ac = 2,025,000c/ac of cells, but the lot cannot be
planted (FLW-01), so no stand, yield or expense follows.

## Verdicts (reported separately)

- **Technical support:** source-live for the seed path; plug path blocked;
  persisted population target missing for flowers.
- **Economic viability:** **not established**. All flower prices, yields,
  seed counts and population bands are `estimate`/`low`; no fixed-seed run was
  executed, and neither the scripted reference nor a single seed can prove
  this input is profitable. FLW-05 records the evidence gap.
- **Repeatability:** source idioms (high-water ids, once keys, `seedSettled`,
  consumption seam, flower cut-cycle normalization) support a second cycle,
  but no replay was probed; runtime repeatability is unverified.

## Exact source symbols

As in the evidence matrix; plus `verification.md` for what was and was not run.
