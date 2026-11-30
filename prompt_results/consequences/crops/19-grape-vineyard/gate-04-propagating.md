# Gate 04 — Propagating (grape vineyard block)

Effects reach the NAV structure, owner-hour capacity, other blocks, fruit lots, lien holders, and successor field use through real callers — except disease and frost-exposure stamping, which lack live callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Care consumes shared owner hours, coupling blocks to each other | `src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate` (`OWNER_HOURS_EXCEEDED`, `enablingTool: end_day`) |
| Registration/availability | Establishment locks the field and carries a NAV structure | `src/farmbench/engine/perennial-blocks.ts#establishBlock`; `#blockStructureId` (`PERENNIAL-<fieldId>`) |
| Handler | Lot value carries care/load/biennial/training history into cash | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` → `#sellPerennialFruitLot` |
| Engine mutation | Structure resale written down by wear, lowering removal salvage | `src/farmbench/engine/perennial-blocks.ts#removeBlock` (salvage = `resaleValueCents`) |
| Scheduler/Night caller | Frost-exposure stamping has no live weather/Night caller | MISSING — `src/farmbench/engine/perennial-blocks.ts#recordBlockWinterInjury` defined and consumed but never called; `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` reads only `cropStand` (pure block fields have none). See F-GR-01 |
| Persisted state | No block disease state exists to carry pressure between blocks | MISSING — `src/farmbench/engine/perennial-blocks.ts` has no disease field; see F-GR-02 |
| Observation/alert | Succession host group named for block successors | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`grape: orchard_replant`) — map entry only, no verified block-successor consumer |
| Recovery action | Lien guard couples lots to program liabilities | `src/farmbench/engine/lender.ts#lienSaleGuard` (`SALE_REQUIRES_LIEN_RELEASE`) |
| Buyer/disposal gate | Bunch/flower lots refused at the fruit outlet with a shared code | `src/farmbench/engine/perennial-blocks.ts#FRUIT_FLOWER_LOT_CODE`; `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` |
| Ledger/NAV settlement | All propagated costs land once in ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partial — NAV/labour/lien propagation live; frost-stamping and disease spread helper-only or absent.

Evidence class: source-verified (gap items: source-verified absence of callers).
