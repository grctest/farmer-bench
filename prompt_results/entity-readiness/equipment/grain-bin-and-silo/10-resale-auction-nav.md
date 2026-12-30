# Stage 10 — Resale, auction and NAV

**Stage verdict: Partially functional — condition-priced sale exists and posts once; the 800,000¢ anchor is gross, there is no structure auction, and the silo has no resale structure (F-01, F-06, F-07).**

## Evidence matrix

| Check | Result | Source | Evidence |
|---|---|---|---|
| condition-70 published resale 800,000¢ | yes | `scenario.ts:133`; `structureResaleValueAtCondition` (`machinery.ts:514`) | source-verified |
| `resaleValueAtCondition` is a live caller of sell | yes via `structureResaleValueAtCondition` → `sell_structure` | `structures.ts:204`; `machinery.ts:493` | source-verified |
| auction fees/buyer terms from source truth | yes — engine `auctionSettlement` (3 % + 15,000¢); caller price/transport ignored | `machinery.ts:2218`; `structures.ts:270-300` | source-verified |
| caller-supplied price cannot mint | yes — echoed `ignoredArgs` | `structures.ts:29-41`, `:268-277` | source-verified |
| cash receivable/NAV post once | yes — single `postLedgerEntry` with cash/`structures`/`other_income`/`losses` | `structures.ts:320-355` | source-verified |
| failed/storm-damaged structure worth less | yes — resale = full basis × condition / 100 | `machinery.ts:493-540` | source-verified |
| structure removed from inventory on sale | yes — structure + linked asset + pond retired | `structures.ts:355-410` | source-verified |
| `auctionRealisedGrossCents` applied to structures | **no** — machinery-only | `machinery-auction.ts:70`; `machinery.ts:2058` | source-verified (F-07) |
| `scoreFarmRun` counts structures and stored grain | yes — structures sum (`scoring.ts:884`), inventory sum (`:852`) | `scoring.ts:1408` | source-verified |
| published anchor equals cash realised | **no** — nets 761,000¢ at condition 70 | `machinery.ts:1895-1898` | source-verified (F-06) |
| sale refused while the bin holds grain | yes — `structureInUse` → `PRECONDITION_FAILED` | `structures.ts:60-116` | source-verified |

## Trace

| Link | Symbol |
|---|---|
| Public tool | `sell_structure` (`structures.ts:219`) |
| Schema | `structureId`/`structure_id`; price keys accepted but ignored |
| Handler | `structureSaleGrossCents` → `auctionSettlement` → ledger |
| Engine | `structureResaleValueAtCondition`, `structureSaleBasisCents`, `auctionSettlement` |
| Persisted | removes structure + `infrastructureAssetId`; clears `housingId`/`layUpStructureId`; updates ledger |
| Invariants | `assertStructures` no dangling ids; `lienSaleGuard` refuses pledged collateral |
| Observation | `observe-views.ts:2784` asset-sales structure rows; `get_structure_status` |
| Ledger/NAV | cash debit, `structures`/`other_income`/`losses`; NAV excludes sold asset |
| Gaps | F-06 net vs gross; F-07 no auction outlet; F-01 no silo |

## Notes

- An opening structure with no recorded cost basis treats proceeds as
  `other_income` (no negative asset account).
- A failed structure can still be sold at its damaged condition value.
