# Stage 7 — Florist sale — cut-flower farmer (v6 re-run)

**Verdict:** Functional (source-only); FF-03 and AUD-03 resolved. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `sell_direct`, `sell_product`, `get_market_channels`, `get_market_standing` | `tools/registry/market-channels.ts#marketChannelsToolEntries`, `tools/registry/markets.ts` | M/A/E | source-verified |
| Effective | channel acceptance | `markets.json:florist_direct` (florist_a/b/c), `:108-122#flower_cull` (cull only, -60%, bunch) | committed-artifact / source-verified | — |
| Effective | standing + caller-price gates | `market-channels.ts:359-370#buyerStandingBlock`, `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/buyer-standing.ts`, `engine/direct-channels.ts#directCapacityRemaining` | one-time inventory consumption | source-verified |
| Effective | non-bushel gate | `market-sale-paths.ts#bushelOnlyLotBlock`/`NON_BUSHEL_LOT_CODE` | bunch never read as bushel | source-verified |

## Trace

`florist_direct` accepts graded florist bunches and `flower_cull` now accepts only cull bunches (prior FF-03 resolved), so auctioned cull stems have a live liquidation outlet. `sell_direct` calls `buyerStandingBlock` before price/capacity logic (prior AUD-03 resolved); `settledLotPriceCents` rejects caller prices, `directCapacityRemaining` enforces per-day bunch capacity, and `bushelOnlyLotBlock` fails closed on unit mismatch. Cash posts once and inventory is consumed once. No open finding at this stage.

Finding link: none (FF-03/AUD-03 resolved — see [findings-and-fixes.md](../findings-and-fixes.md#resolved-in-current-source-do-not-re-report)).

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `FLOWER_CROP_IDS`, `applyFlowerHarvestCompletion`, `flowerCoolingGate`, `buyerStandingBlock`, `flower_cull`, `harvestGradeForCrop`. Historical stage analysis above is retained.
