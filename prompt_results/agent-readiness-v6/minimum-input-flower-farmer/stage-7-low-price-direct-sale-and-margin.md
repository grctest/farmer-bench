# Stage 7 — Low-price direct sale and margin (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Caller-price rejection, standing, capacity, and a cull outlet are all live at the direct outlets.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| direct sale + caller-price rejection | `engine/market-sale-paths.ts#settledLotPriceCents`, `tools/registry/markets.ts#marketsToolEntries`, `market-channels.ts` | source-verified | supported |
| standing / capacity gates | `engine/direct-channels.ts#directPremiumPct`, `directCapacityRemaining`; `buyerStandingBlock` (`market-channels.ts:359`) | source-verified | **AUD-03 fixed** |
| low-grade / cull outlet | `flower_cull` channel (`markets.json:108-122`), `isCullChannel` (`direct-channels.ts:76`), grade gate (`market-channels.ts:542`) | source-verified | **MI-06 fixed** |
| one-time cash posting | `engine/ledger.ts#postLedgerEntry`, inventory consumption via `storage-logistics.ts#consumeInventoryQuantity` | source-verified | supported |
| observation of outlets | `engine/observe.ts#buildObservation`, `flowerEnterpriseObservation` | source-verified | supported |
| high-input margin baseline | same seed, priced inputs vs saved spend — source-only, not executed | source-verified | economics not verifiable |

**Trace:** `sell_direct` → standing + capacity + grade gates → `settledLotPriceCents` ignores caller price → `consumeInventoryQuantity` once → ledger cash/receivable → NAV. Negative paths (wrong unit, bad standing, cull into florist_direct) reject non-destructively with specific codes.

**Verdict: supported (AUD-03 and MI-06 resolved; no open finding).** Margin comparison not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `applyFlowerHarvestCompletion`, `NO_COOLER_TEMPERATURE_C`, `advanceFlowerQuality`, `flower_cull`, `buyerStandingBlock`. Historical stage analysis above is retained.
