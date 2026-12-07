# Gate 7 — Recoverable at real cost

**Verdict: pass.**

Drain, repair, replant, winterise, protect, cull and prune are reachable, bounded and charged with residual damage kept.

| Field | Trace |
|---|---|
| Public tool/action and schema | tile-repair work order; burst repair tool; `winterise`; replant; cull; prune |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (blowout creates `repair_tile` construct order with `repairCostCents`); `src/farmbench/engine/water-rights.ts#applyBurstToField`, `#clearBurstFromField`; `src/farmbench/engine/perennial-blocks.ts#removeBlock` |
| Scheduler/Night caller | Night stamp writer for blowout/burst |
| Persisted state | `tileBlowout`, `burstUntilDay`/`burstCostPosted`, stand, block removal |
| Observation/alert | `TILE_BLOWOUT`, `BURST_PIPE`, block alerts |
| Recovery action | repair_tile order, burst repair, replant, prune |
| Buyer/disposal gate | post-repair grade |
| Ledger/NAV settlement | one-time repair record + posting |
| Exact source symbol | `src/farmbench/engine/water-rights.ts#burstPipeOutcome`, `#clearBurstFromField`; `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` |
| Evidence class | source-verified |

Notes: a blown tile queues a priced repair order rather than silently clearing; a
repaired burst clears both the stamp and the posted-cost marker so a second
repair cannot double-charge. Replant restores a stand but not the missed window
or soil/pest history.
