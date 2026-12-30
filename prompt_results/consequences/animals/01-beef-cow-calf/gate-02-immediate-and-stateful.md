# Gate 2 — Immediate and stateful

## Verdict

**Partially functional.** Omission actions have immediate persisted effects in reserves, condition, health, disease, care stamps, or incident state. The healthy opening state is contaminated by F-01, which persists an incorrect BCS and clinical-sickness flag immediately after the first Night.

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_livestock` with `action=feed or water or treat or breed or parturition or assist_birth or colostrum or call_vet or sell`; `husbandry_task` with `feed`, `water`, `bedding`, `clean`, `pen_cleaning`, `vaccinate`, `deworm`, `foot_trim`, `inspect`, `vet`, `dispose`; `rotate_pasture`; `schedule_health_programme`; `run_herd_diagnostic`; all accept an explicit `herdId`. |
| Registration / availability | Livestock-domain tools require `state.livestock.length > 0`; `buy_livestock` is available to create the initial herd; paid diagnostics also require cash and the published skill/certification gate. |
| Handler | `feedLivestock`, `waterLivestock`, `treatLivestock`, `sellLivestock`, `manageLivestockHusbandry`, `invokeRotatePasture`, `runHealthDiagnostic`, and `buyLivestock`. |
| Engine mutation | `creditCareReserves` changes `feedReserveKg`/`waterReserveL` and posts a ledger debit; `recordCareTask` stamps `care` and applies a bounded health delta; `herdDiscipline`/`herdSufficiency` set condition and health penalties; `advanceHerdDisease` writes `disease` and `quarantined`; `dystociaAtCalving` writes calf loss and dam health penalty; `giveColostrum` writes `calvesFed`/`calvesMissed`; `consumeHerdIncidentTick`/`advanceHerdIncidentsNight` write health/condition/feed loss. |
| Scheduler / Night caller | Every lazy omission is resolved by `createLivestockSystem` → `advanceHerdForTick` at Night; `advanceHerdIncidentsNight` consumes persisted fire/spill events; `advanceDisposalCompounding` consumes persisted death movements. |
| Persisted state | Immediate fields include `feedReserveKg`, `waterReserveL`, `healthPct`, `conditionScore`, `conditionScoreHistory`, `disease`, `clinicalSick`, `care.recentTasks`, `colostrum`, `breeding`, `movements`, and `incident.severityPoints`. |
| Observation / alert | `careOverdueNotice`, `NOTICE-COLD-STRESS-DANGER`, `NOTICE-DYSTOCIA`, `NOTICE-HERD-ATTRITION`, `NOTICE-HERD-REALIZED-LOSS`, `NOTICE-FEEDHAZARD`, `get_herd_status`, and `buildObservation` read persisted state. |
| Recovery action | Feed/water tasks, paddock rest, bedding/clean/remediate_pen, vet, assisted birth, colostrum, targeted drench, treatment, and dispose are all reachable, but each must be paid and is bounded. |
| Buyer / disposal gate | `livestockSaleGate` reads the same persisted clinical/quarantine/withdrawal state; `processorDeliveryAcceptance` reads persisted clinical/quarantine flags; disposal uses `staleDisposalClock`. |
| Ledger / NAV settlement | Care supply/cash postings use `postLedgerEntry`; mortality book-value write-downs use `livestockWriteOffEntries` and `settleHerdBookValue`; illness and condition changes alter future cull value and NAV rather than minting cash. |
| Exact source symbols | `src/farmbench/engine/care.ts#creditCareReserves`, `#recordCareTask`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`; `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving`; `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`. |
| Evidence class | `source-verified`; no runtime probe. |

## Immediate-effect proof

- A feed/water reserve shortfall changes `feedReserveKg`/`waterReserveL` first, then `herdSufficiency` computes sufficiency and `advanceHerdForTick` subtracts health and condition. The state is not a projection: the fields are written by the Night tick.
- A fire/spill event first seeds `herd.incident` via `seedHerdIncidentsFromEvents`; `advanceHerdIncidentsNight` immediately applies `healthDebit`, `conditionDebit`, and `feedLossKg` through `consumeHerdIncidentTick`.
- Bedding omission with *no* record is the F-07 exception: `daysSinceBedding` returns null and `beddingStalenessPenaltyPerDay` returns 0, so the first state change never occurs for a never-bedded beef herd.
- The critical F-01 exception is the healthy purchase baseline: on the first Night, `herdSufficiency` computes `bodyConditionScore(250, 550) = 1`, and `deriveClinicalSick` writes `clinicalSick=true` because condition is at or below 2. This is a false immediate effect.
