# Gate 1 — Triggerable and reachable

**Verdict: Fully functional (source-verified).**

Infection, movement or exposure occurs through public tools or Night paths.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `buy_livestock`, `move_herd`, `husbandry_task`, `manage_livestock`; `TOOL_REGISTRY` |
| Registration / availability predicate | `availableToolsForState` |
| Handler | `dispatcher.ts#invokeToolCore` |
| Engine mutation | `livestock-husbandry.ts#arrivalStandstill`; disease writer on `HerdState.disease`; material-vector episode writer |
| Scheduler / Night caller | `tick.ts#runTick` disease pass |
| Persisted state | `HerdState.disease`, `HealthEpisodeState` |
| Observation / alert | `herdDecisionProjection` |
| Recovery action | diagnose/treat/isolate |
| Buyer / disposal gate | `livestockSaleGate` |
| Ledger / NAV settlement | `postLedgerEntry` |
| Exact source symbol | `src/farmbench/engine/state/herd-care-state.ts#HerdDiseaseState` |
| Evidence class | source-verified |

## Notes
A bought-in sick animal is reachable via `buy_livestock` and is then held by arrival standstill and
quarantine. Infection pressure is a persisted disease record, not a prose event.
