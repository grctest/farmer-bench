# Gate 09 — Settled and durable (ornamental sunflower)

Hive, seed, labour, cooler energy, lot removal, cash, receivables, and NAV post once and survive snapshots, replay, and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Florist settlement guarded once per day-key against duplicates | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (`onceKey` → `ALREADY_SETTLED`) |
| Registration/availability | Demand cap enforced before any posting | `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches`; `CAPACITY_EXCEEDED` before inventory scan |
| Handler | Harvest completion mints one `FL-<order>` lot with integer bunches | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` |
| Engine mutation | Partial takes remove exactly the taken bunches; leftovers rewritten to cull once | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (taken-by-lot map, single rewrite) |
| Scheduler/Night caller | No Night path re-posts revenue; decay only downgrades lots | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (no ledger move) |
| Persisted state | Lot removal via quantity consumption on sale and disposal | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` |
| Observation/alert | Settlement records accumulate with crop/year/day keys for audit | `src/farmbench/engine/flower-enterprise.ts#flowerDemandRolloverSnapshot` |
| Recovery action | Disposal consumes exactly the disposed bunches with one loss posting | `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` |
| Buyer/disposal gate | Duplicate lot, zero/negative, and non-bunch disposal attempts rejected | `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` (`NO_SUCH_LOT`, `VALIDATION_ERROR`) |
| Ledger/NAV settlement | Cash/NAV recomputed from ledger balances; no double-post on retry | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass

Evidence class: source-verified; replay durability not runtime-probed (see verification.md).
