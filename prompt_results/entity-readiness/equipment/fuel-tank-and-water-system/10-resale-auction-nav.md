# Stage 10 — Resale, auction and NAV

**Stage verdict: Partially functional** (condition-driven sale is live and one-shot; opening NAV anchors exceed cash realisation — FS-OPEN-NAV).

## Public tool / action and schema

- `sell_structure` (`src/farmbench/tools/registry/structures.ts#structuresToolEntries`, order 46.6, domain `machinery`, phase `M/A/E`): provider schema admits `structureId`/`structure_id` and echoes price/transport keys in `ignoredArgs` (`IGNORED_STRUCTURE_PRICE_ARGS`, `IGNORED_STRUCTURE_TRANSPORT_ARGS`). Addresses `'fuel_tank'` and `'water_system'` by id; no caller price key survives.
- Machine auction tools are separate (`src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`) and do not apply to fixed utilities; `auctionRealisedGrossCents` is the machine-auction authority, not the structure-sale authority (documented separation in `lat.md/machinery-labor.md`).

## Handler → engine mutation → persisted state

- `src/farmbench/tools/registry/structures.ts#structureSaleGrossCents` calls `src/farmbench/engine/machinery.ts#structureResaleValueAtCondition` → `#resaleValueAtCondition` → `#assetFullConditionValueCents`, so the condition-scaled gross comes from source truth. With no stamped basis, `#assetFullConditionValueCents` back-solves `resale × 100 / condition`, reproducing 300,000¢ at cond 80 and 500,000¢ at cond 70.
- `#sell_structure` nets through `src/farmbench/engine/machinery.ts#auctionSettlement` (3% commission + 15,000¢ transport), checks `structureInUse` and `lienSaleGuard`, books `cash` debit / `structures` credit / `other_income` or `losses` balancing entries, removes the structure and clears `housingId`/`layUpStructureId`/protected seams. Postings balance via `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- `auctionRealisedGrossCents` (`machinery.ts#1954`) has live callers in `auctionHammerWithReserve` and the machine auction settlement path, but **not** in `sell_structure` — fixed utilities are sold at the condition-scaled quote, not the RNG/hours/age auction price. This is a deliberate split, not a dead helper.
- A second sale returns `UNKNOWN_STRUCTURE` (row removed), so cash cannot post twice; NAV counts both assets via `src/farmbench/engine/scoring.ts#structureNavBasisCents` and applies a write-down only when a `fullResaleValueCents` basis is stamped (`#structureWriteDownCents`).

## Scheduler / Night caller

`src/farmbench/engine/scoring.ts#scoreFarmRun` reads the same `structures` bucket at season end; `src/farmbench/engine/finance-system.ts` closes the period once; tick invariants re-check state after every phase.

## Observation / alert / ledger / NAV

The sale result publishes `grossCents`, `netCents`, `ignoredArgs` and the ledger id; `buildObservation` does not publish a structure-specific disposal preview (the tool description discloses the commission/transport). NAV `structures` bucket includes both utilities at book basis, which exceeds the 276,000¢ / 470,000¢ cash realisation (FS-OPEN-NAV).

## Exact source symbol

`src/farmbench/tools/registry/structures.ts#sell_structure`/`#structureSaleGrossCents`/`#structureInUse` · `src/farmbench/engine/machinery.ts#resaleValueAtCondition`/`#structureResaleValueAtCondition`/`#auctionSettlement`/`#auctionRealisedGrossCents` · `src/farmbench/engine/scoring.ts#structureNavBasisCents`/`#structureWriteDownCents`/`#scoreFarmRun`.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Sale quote from source truth, not caller label | source-verified | `#structureSaleGrossCents`, `ignoredArgs` | Pass |
| Cash/NAV post once; asset removed | source-verified | `#sell_structure`, `postLedgerEntry` | Pass |
| Damaged/flooded utility worth less than sound | source-verified | condition-scaled basis + `#applyStructureConditionWrite` | Pass |
| Both assets counted in `scoreFarmRun` | source-verified | `scoring.ts#structureNavBasisCents` | Pass |
| Opening NAV anchors equal realisable cash | source-verified arithmetic | 300,000/500,000 vs 276,000/470,000 net | **Fail — FS-OPEN-NAV** |
| `auctionRealisedGrossCents` is a live sell action caller | source-verified | live for machine auctions, not for `sell_structure` | N/A (documented split; committed-artifact `lat.md/machinery-labor.md`) |

Back to the [pack index](README.md).
