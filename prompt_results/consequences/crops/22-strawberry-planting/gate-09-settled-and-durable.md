# Gate 9 — Settled and durable (strawberry)

Care, harvest, sale and removal ledger lines, lot removal, cash and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | All five mutating tools return `{ ok, state, data }` with new immutable state; failures return `{ ok: false, code }` with unchanged state | `src/farmbench/engine/perennial-blocks.ts#PerennialResult`, `#establishBlock` |
| Registration/availability predicate | `DUPLICATE_LOT`, `ALREADY_HARVESTED`, once-per-year guards and `INSUFFICIENT_FUNDS` make every retry a rejection, not a second posting | `src/farmbench/engine/perennial-blocks.ts#harvestBlock`, `#pruneBlock`, `#thinFruit` |
| Handler | Precondition checks run before any state copy or ledger append, so rejected calls mutate nothing | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |
| Engine mutation | `recordBlockYield` ignores same-kind same-year duplicates (advisory vs real kept distinct) | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` |
| Scheduler/Night caller | Ledger is append-only; replay re-appends from the same base rather than rewriting settled lines | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Persisted state | Cash always re-derives via `accountBalanceCents`; inventory removal via `consumeInventoryQuantity` fully consumes the lot | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` |
| Observation/alert | Sale retry after success finds no lot (`NO_SUCH_LOT`); removal retry finds no block (`NO_PERENNIAL_BLOCK`) | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, `#removeBlock` |
| Recovery action | Duplicate care/sale/removal calls are safe rejections with no second charge and no second healing | `src/farmbench/engine/perennial-blocks.ts#applyBlockWork` |
| Buyer/disposal gate | Lien guard evaluated at sale time from live applications state, so replay with a new lien still refuses | `src/farmbench/engine/lender.ts#lienSaleGuard` |
| Ledger/NAV settlement | Establishment/care/sale/removal each post exactly one balanced entry; `computeNav` / `forcedLiquidationNav` read live structures + ledger | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav` |

Year rollover adds no phantom postings: stamps, history, age, tags and the structure all
persist by derivation, and the lot settles identically before or after the boundary.

Verdict: **Fully functional**

Evidence class: source-verified
