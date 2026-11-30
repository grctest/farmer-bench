# Stage 6 — Channel separation (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Flowers route to florist/cull bunch channels; sunflower to IP oil/spot grain; each rejects the other's lot.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| channel set | `tools/registry/markets.ts#marketsToolEntries`, `market-channels.ts#marketChannelsToolEntries`, `markets-specialty.ts#specialtyMarketToolEntries` | source-verified | supported |
| IP settlement / cleanout | `specialty-contracts.ts#identityPreservedSettlementCents` (`:323`), `cleanoutComplete` (`:247`), wired in `markets-specialty.ts:1380` | source-verified | supported |
| caller-price rejection | `market-sale-paths.ts#settledLotPriceCents` (`:205`) | source-verified | supported |
| standing / wrong-lot gates | `buyerStandingBlock` (`market-channels.ts:359`), grade gate (`:542`), unit gate (`markets.ts:557`) | source-verified | **AUD-03 fixed** |
| cull outlet | `flower_cull` channel (`markets.json:108-122`) | source-verified | **MX-06 fixed** |

**Trace:** `sell_direct`/`sell_product`/`sell_spot`/`sign_specialty_contract` → standing + grade + unit gates → state-derived price → one-time inventory consumption → receivable/ledger → NAV. `oil_crush` is restricted to oilseed `sunflower` in pounds, so a flower bunch cannot enter by alias; `florist_direct`/`flower_cull` require flower crops in bunches.

**Verdict: supported (AUD-03/MX-06 resolved; no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: MX-05/MX-06 resolved — disjoint lot prefixes and channel separation live. Current symbols: `varietiesForCrop`, `FL-${order.id}` lot prefix, `L-${order.id}`, `flower_cull`, `oil_crush`, `isFlowerLot`. Historical stage analysis above is retained.
