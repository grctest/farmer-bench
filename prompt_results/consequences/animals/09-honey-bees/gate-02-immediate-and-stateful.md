# Gate 2 — Immediate and stateful (honey bees)

The first material bee omission mutates persisted colony, mite, feed, queen, taint, contract or lot state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Omission is expressed by skipping `manage_bees action=feed/treat/requeen`, by `place`/`reposition` to a spray-adjacent yard, or by `accept_contract` without delivery; schemas come from `exportToolSchemas`. | `src/farmbench/tools/registry.ts#exportToolSchemas`; `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`; `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` |
| Registration/availability predicate | `establish` requires catalog, cap 30 and cash; `splitGate` requires queenright, ≥10,000 population, health ≥50, no withdrawal, ≥5 kg syrup and season; `contractBloomSpray` requires a real applied spray order. | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore`; `src/farmbench/engine/apiary-gates.ts#splitGate`, `#contractBloomSpray`, `#SPLIT_MIN_HEALTH_PCT` |
| Handler | `manageBeesFeed` updates syrup reserve and feed ETA; `manageBeesTreat` stamps a dose and `honeyWithdrawalUntilTick`; `manageBeesRequeue` stamps `queenStatus` and recovery ticks. | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesFeed`, `#manageBeesTreat`, `#manageBeesRequeue` |
| Engine mutation | `updateColony` returns a new colony with population rounded, mite level clamped to ≤1 and health debited 0.5 when `miteLevel > MITE_HEALTH_DEBIT_THRESHOLD`; `settleApiaryWinterAndStorage` debits winter feed deficit and smoke taint. | `src/farmbench/engine/bees.ts#updateColony`, `#MITE_HEALTH_DEBIT_PER_TICK`; `src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD`; `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` |
| Scheduler/Night caller | `createApiarySystem.run` calls `updateColony` and `settleApiaryWinterAndStorage` each tick and resolves pollination contracts at season end. | `src/farmbench/engine/bees.ts#createApiarySystem` |
| Persisted state | `ColonyState` fields, `ApiaryState.queenStatus/placement/valueCents`, `MiteTreatmentState`, `honeyWithdrawalUntilTick`, `smokeTaintPct`, `storedGrade`, `forageDearthTicks`, `ApiaryPollinationContract`. | `src/farmbench/engine/bees.ts#ColonyState`, `#ApiaryState`, `#MiteTreatmentState`, `#ApiaryPollinationContract` |
| Observation/alert | `apiaryAlerts` and `get_apiary_quality` expose the mutated health/mite/queen/withdrawal immediately after the Night run. | `src/farmbench/engine/bees.ts#apiaryAlerts`; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` |
| Recovery action | Feed, treat within withdrawal, requeen, split, reposition and `clean_storage` change the persisted seam and charge a cost. | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`, `#manageBeesCleanStorage` |
| Buyer/disposal gate | `honeyTradeBlocked` refuses honey while `honeyWithdrawalUntilTick > clock.ticks`; `honeyGradeFromHiveState` derives grade from persisted moisture/purity/residue/taint/health. | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`; `src/farmbench/engine/apiary-quality.ts#honeyGradeFromHiveState` |
| Ledger/NAV settlement | `postLedgerEntry` posts establish/feed/treatment; `computeNav` reads `honeyGradeCents` from persisted grade via `HONEY_GRADE_BOOK_CENTS`. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown` |

Verdict: Fully functional
Evidence class: source-verified
