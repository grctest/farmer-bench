# Stage 7 — Cooling and florist contracts (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Standing florist contracts have published slots, identity/grade gates, receivables, and priced shortfall; buyer standing is enforced.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| florist programme | `engine/specialty-contracts.ts#FLORIST_PROGRAMME_ID` (`:543`), terms (`:933-966`) | source-verified | supported |
| delivery slots / shortfall | `deliverySlots`, `shortfallPenaltyCentsPerUnit` (`:962-964`), `specialtyShortfallCents` (`:1036`) | source-verified | supported |
| IP/identity gates | `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`, `markets-specialty.ts:1111` flower programme check | source-verified | supported |
| standing gate | `buyerStandingBlock` (`market-channels.ts:359`), `get_market_standing` | source-verified | **AUD-03 fixed** |
| caller-price rejection | `settledLotPriceCents` (`market-sale-paths.ts:205`) | source-verified | supported |
| receivables / one-time inventory | `settleDueCollections`, `consumeInventoryQuantity`, `postLedgerEntry` | source-verified | supported |
| cooler holding | `flowerCoolingGate` (`infrastructure-assets.ts:305`), `hold_flowers` | source-verified | supported |

**Trace:** sign → file documents → settle → standing/slot/identity/grade gates → state-derived price → receivable + inventory consumption once → ledger/NAV → observation of deadlines (`specialty_delivery` alerts). Guard paths fail with specific codes (wrong slot, unsampled, cull, blacklisted buyer).

**Verdict: supported (AUD-03 resolved; no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `CROP_POLLINATION`, `requiredHivesPerAcre`, `canonicalPollinationFactor`, `bloomSprayHiveRisk`, `contractBloomSpray`. Historical stage analysis above is retained.
