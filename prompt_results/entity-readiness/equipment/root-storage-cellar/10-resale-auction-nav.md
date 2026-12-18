# Stage 10 — Resale, auction and NAV

**Verdict: Partially functional**

## Claim under test

The cellar is a fixed asset with condition-driven resale; `resaleValueAtCondition` and `auctionRealisedGrossCents` are live on a sell action; auction price comes from source truth; cash/receivables/NAV post once; a storm-damaged or failed cellar sells for less; the asset is removed on disposal; `scoreFarmRun` counts structure, stored cwt and receivable.

## Complete trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `sell_structure` (machinery domain, `M/A/E`) is provider-visible; `structureResaleValueAtCondition`, `auctionSettlement`, `assetFullConditionValueCents` are live engine authorities (`structures.ts#structuresToolEntries:187–344`; `machinery.ts:506–532`). | source-verified |
| Reachable | Sale by `structureId`; `UNKNOWN_STRUCTURE` for bad id; `structureInUse` blocks sale while the cellar holds inventory; `lienSaleGuard` blocks a liened structure (`structures.ts:199–244`). | source-verified |
| Executed (price) | `structureSaleGrossCents` → `structureResaleValueAtCondition` → `resaleValueAtCondition` (full-condition basis × condition/100). `auctionSettlement(gross, AUCTION_TRANSPORT_CENTS)` applies the 3 % commission and flat transport; caller price/transport args are ignored and echoed. `bookValueCents = gross`, gain/loss posted to `other_income`/`losses`. | source-verified |
| Effective | Condition writes down resale at storm/flood time via `applyStructureConditionWrite`; a damaged cellar therefore sells below a maintained one. On success the structure is filtered out of `state.structures`, and `clearProtectedStructureSeams`, herd `housingId` and machine `layUpStructureId` seams are cleaned (`structures.ts:307–338`). | source-verified |
| Effective (NAV) | `collectRawSums` sums `lot.valueCents` (stored roots), `structureNavBasisCents(structure)` for every structure, and `receivables` from the ledger; structure/asset write-downs and the `structures` haircut flow into `scoreFarmRun` (`scoring.ts#collectRawSums:765–859`, `#scoreFarmRun:1291+`). | source-verified |
| Settled once | One balanced ledger entry per sale; `assertStateInvariants` rejects any post-invoke state with a lot referencing a missing structure, preventing a double-sale leaving dangling inventory. | source-verified |

## Defect / caveat

- **RC-AUCTION-PATH (Low):** `auctionRealisedGrossCents` (seeded condition × hours × age × market-day noise) is a live caller on **machine** auctions (`machinery-auction.ts`, `quotes.ts`) but **not** on the cellar sale. The cellar uses deterministic `auctionSettlement` on `resaleValueAtCondition`. Price is still source truth (no caller label), but the advertised realised-auction path does not price structures, so a cellar sale has no auction-noise realization. This is informational, not a money-mint defect.

## Evidence matrix

| Symbol | Role | Class |
|---|---|---|
| `sell_structure` | cellar disposal | source-verified |
| `structureResaleValueAtCondition` / `resaleValueAtCondition` | condition-driven resale | source-verified |
| `auctionSettlement` | commission/transport settlement | source-verified |
| `auctionRealisedGrossCents` | machine-only auction noise | source-verified |
| `collectRawSums`, `scoreFarmRun` | NAV structure/inventory/receivable | source-verified |

Back to the [pack index](README.md).
