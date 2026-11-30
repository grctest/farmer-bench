# Gate 10 — Repeatable and economical (beef cow-calf)

A second cow-calf season reaches terminal state without harness faults, guard paths fail safely, and technical support is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A second cycle repeats `buy_livestock` → `manage_livestock` tasks → `sell_product`/`send_to_processing`; `advance_one_day` and `rest_until_fit` are available for guard-path recovery. | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/registry.ts#availableToolsForState` |
| Registration/availability predicate | `ANIMAL_IDS` and catalog `units 6-40` bound a second purchase; `HERD_HOUSING_CAPS.beef_cow_calf` stays fixed; detail selection is once per run via `resolveLivestockDetail`. | `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`; `src/farmbench/engine/run-config.ts#resolveLivestockDetail` |
| Handler | Repeated handlers are idempotent on ledger ids, notice ids (`uniqueNoticeId`) and movement high-water ids; `recordHerdBirth` uses `sameBirth` to avoid double newborn counts. | `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth`; `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Engine mutation | `withdrawalTicksRemaining`, `disease.daysRemaining`, `conditionScoreHistory` and genetics records carry into the next season; `resetColostrumForYear` clears only the neonatal counters at the next birth. | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`; `src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear`; `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Scheduler/Night caller | The same `advanceHerdForTick` and Night chain run on day 366+; `advanceDisposalCompounding` is still gated by `rulesetId === 'realism_v1'` or the enable flag, so a second `standard` year sees no compounding. | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` |
| Persisted state | `HerdState`, `state.ledger`, `inventory` lots, `genetics.records`, `notices` and `scheduled` persist through snapshot/replay and year rollover. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/persistence/run-store.ts#scoreFarmRun` |
| Observation/alert | `buildObservation` remains live in the second season; `enterpriseAlerts` re-derives disease and health warnings from the carried state; no alert is only issued after terminal loss. | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts` |
| Recovery action | Repeat paid recovery reuses `giveColostrum`, `recordTreatment`, `vaccinateHerd` and `chooseDisposalMethod` with the same bounds; a second calving complication is recorded, not silently healed. | `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`; `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`; `src/farmbench/engine/predation.ts#DISPOSAL_METHODS` |
| Buyer/disposal gate | The same `livestockSaleGate` and `lotConsumptionBlock` are applied to every cycle; a caller cannot carry a cleared flag into season two because clear flags are in `IGNORED_MOVEMENT_CLEAR_FLAGS`. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` |
| Ledger/NAV settlement | `computeNav`, `forcedLiquidationNav` and `scoreFarmRun` recompute deterministically; any observed profit or loss would be a run-level economic result, not a consequence-support claim. | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — no source-only proof of a second-cycle terminal state or of seed-level economics; no dispatcher probe was authorized.

Verdict: Partially functional
Evidence class: source-verified
