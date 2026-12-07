# Gate 2 — Immediate and stateful

**Verdict: Fully functional (source-verified).**

The event stamps a persisted health episode, disease, quarantine or hold on real entities.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `buy_livestock`, `move_herd`, `sell_product` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `HerdState.disease` write; `HealthEpisodeState` append (bounded by `FOUNDATION_BOUNDS.maxHealthEpisodes = 64`) |
| Scheduler / Night caller | `runTick` |
| Persisted state | `disease.quarantined`, `disease.daysRemaining`, `healthEpisode.materialLotId` |
| Observation / alert | `herdDecisionProjection` |
| Recovery action | `recordTreatment`, quarantine clearance |
| Buyer / disposal gate | `livestockSaleGate` QUARANTINE_BLOCK |
| Ledger / NAV settlement | `computeNav` |
| Exact source symbol | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` |
| Evidence class | source-verified |

## Notes
`HealthEpisodeState` persists absolute start day/year, optional end, `vectorKind` and `materialLotId`
(`foundation-seams.ts:548-567`); `HerdDiseaseState.quarantined` blocks milk/meat sales
(`herd-care-state.ts:76-88`).
