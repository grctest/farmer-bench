# Stage 3 — Batch processing and lot minting

Verifies real raw-lot consumption, trim/premium math, integer output and id uniqueness.

| Claim | Evidence | Class |
|---|---|---|
| Live tool and handler | `tools/registry/crop-animal-expansion.ts#process_harvest_lot:98-124` → `engine/postharvest.ts#processHarvestLot:397` | source-verified |
| Raw lot drawn and unit-converted | `lotQuantityKg`/`kgToLotUnit` (`:184-252`), `consumedUnits` bounded by capacity (`:434-460`) | source-verified |
| Graded lot minted, integer | `<lot.id>-GRADED` with collision suffix (`:475-483`), `keptUnits` integer, `quantity: keptUnits` (`:488-505`) | source-verified |
| Costs from profile/catalog | labour `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` (`:162`, `:444-451`), energy `energyCentsPerKg` (`:450`) | source-verified |
| Premium unposted | `processedValue` (`:461-464`) exceeds cost basis; ledger only posts `costCents` (`:520-529`) — **PH-01** | source-verified |

**Trace:** tool → `processHarvestLot` → `lotQuantityKg` → capacity/prune → `postLedgerEntry(labor/utilities/cash)` → `inventory[]` graded lot + raw remainder → `processedKg` day key → `get_postharvest_status` → `computeNav`.
**Verdict:** PASS with PH-01 (state/ledger divergence, no cash mint).
