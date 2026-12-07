# Stage 4 — First cut (harvest into bunch inventory)

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `harvest_field` registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Reachable | Pass | readiness gate: flowering, inside cut window, under annual cut count | `src/farmbench/engine/flower-contract.ts#flowerHarvestReady:130-142` |
| Executed | Pass | completion routes to `applyFlowerHarvestCompletion` | `src/farmbench/engine/crop-completion-harvest.ts:406`, `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion:1368` |
| Effective | Pass | mints `FL-${order.id}` lot in `bunch` unit with state-derived grade | `src/farmbench/engine/crop-completion.ts:1537-1558` |
| Observable/recoverable | Partial | no-cooler cut is queued with stand intact | `src/farmbench/engine/crop-completion.ts:1445-1477` |
| Settled/durable | Pass | one lot, one harvest log row, stand kept for next cut | `src/farmbench/engine/crop-completion.ts:1648-1658` |
| Repeatable/economical | Not verifiable | cut labour requires worker/PPE/cap | `src/farmbench/engine/labor.ts#postFlowerCutLabour` |

## Trace
- **Tool/schema:** `harvest_field` with field id; no caller grade/price.
- **Registration/availability:** single entry; phase-gated by stand state.
- **Handler:** harvest completion dispatcher.
- **Engine mutation:** `applyFlowerHarvestCompletion` computes quality overlay, bunch yield, nutrient/residue via bunch→lb conversion, increments `cutsThisYear`, resets or clears the stand.
- **Scheduler/Night caller:** harvest work order scheduled via `runScheduler`.
- **Persisted state/invariants:** new inventory lot, soil nutrient uptake, residue; final cut writes field history once per crop year (`withFieldHistoryOncePerCropYear`, `crop-completion.ts:1562-1571`).
- **Observation/alert:** `COOLING_REQUIRED` notice with enabling tool.
- **Ledger/NAV:** cut labour ledger entry (see finding FF-02).
- **Source symbol:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`.

## Stage verdict
**Partially functional.** The first cut mints a unique bunch lot, uses the stem/bunch unit rather than `bu`, and leaves a non-final stand in `planted` for another cut. The two caveats are the hard cooler prerequisite (FF-03) and the labour fallback (FF-02).
