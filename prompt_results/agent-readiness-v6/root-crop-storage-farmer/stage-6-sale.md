# Stage 6 — Sale

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `sell_spot` is the registered crop sale outlet; `sell_product` redirects crop lots with unit-aware hints. | src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries; src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor | source-verified | Pass |
| Reachable | Evening phase, delivery requirement, lien and withdrawal gates apply. | src/farmbench/engine/lender.ts#lienSaleGuard | source-verified | Pass |
| Executed | `sellSpotLot` consumes the lot once and posts cash; caller prices ignored. | src/farmbench/engine/markets.ts#sellSpotLot | source-verified | Pass |
| Effective | `settledLotPriceCents` and `gradeDiscountFromPriceCents` apply grade/storage-adjusted price; freight and quantity shrink are engine-derived. | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents / #gradeDiscountFromPriceCents | source-verified | Pass |
| Observable / recoverable | Lien/withdrawal refusals are specific with enabling tools. | src/farmbench/tools/registry/markets.ts#marketsToolEntries | source-verified | Pass |
| Settled / durable | Balanced cash/crop-sales posting; lot consumed once. | src/farmbench/engine/ledger.ts#postLedgerEntry | source-verified | Pass |
| Repeatable / economical | Repeatable sale; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
