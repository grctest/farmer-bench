# Gate 9 — Settled and durable

Seed, cut labour, cooler energy, lot removal, cash and NAV must post exactly once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `settle_florist_demand`, `build_structure action=flower_cooler`, `create_harvest_work_order`, snapshot/reflection reads. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry/diversification.ts`, `src/farmbench/tools/registry/structures.ts` |
| Registration/availability predicate | Settlement is `M/A/E`; reflection is phase `R`; snapshot reads are persistence-layer. | `src/farmbench/tools/registry/clock.ts#clockToolEntries`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Handler | `settleFloristDemand` posts one cash/crop_sales pair; `buildFlowerCoolerStructure` posts one structures/cash pair. | `src/farmbench/engine/flower-enterprise.ts:297`, `src/farmbench/engine/infrastructure-assets.ts:457` |
| Engine mutation | Inventory is reduced, `flowerDemand.settlements` appended, cash updated from `accountBalanceCents`. | `src/farmbench/engine/flower-enterprise.ts:317` |
| Scheduler/Night caller | Cut labour books once per crop-year-cut key; Night posts cooler operating memo. | `src/farmbench/engine/labor.ts#postFlowerCutLabour`, `src/farmbench/engine/infrastructure-assets.ts` |
| Persisted state | Ledger postings, `finance.cashCents`, lot quantities, settlement keys, structures. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/types.ts` |
| Observation/alert | Budget reads revenue and cost back from ledger memos, so a missed or duplicated posting is visible. | `src/farmbench/engine/flower-enterprise.ts#cropRevenueCents`, `#coolerCostCents` |
| Recovery action | No duplicate refund path: a second settlement returns `ALREADY_SETTLED` before cash. | `src/farmbench/engine/flower-enterprise.ts:227` |
| Buyer/disposal gate | Cull lots remain in inventory with no cash; a duplicate florist call cannot remove them twice. | `src/farmbench/engine/flower-enterprise.ts:268` |
| Ledger/NAV settlement | `computeNav` reads structures and lots; `scoreFarmRun` consumes canonical state hash. | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` |

Idempotence is source-verified: `onceKey = ${yearIndex}:${cropId}:${state.clock.day}` is checked against persisted settlements before any inventory or ledger mutation (`src/farmbench/engine/flower-enterprise.ts:225`); `postLedgerEntry` is the single posting seam; snapshot dedupe is `(run_id, tick, state_hash)` in `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`; `buildFlowerCoolerStructure` throws on duplicate structure or asset id (`:449`). No route mints cash from a caller price, and replay of an identical call returns the cached dispatcher envelope (`src/farmbench/tools/registry.ts#TOOL_REGISTRY` dry-run wrapper and `src/farmbench/runner/dispatcher.ts#invokeTool`).

Verdict: Fully functional. Evidence class: source-verified.
