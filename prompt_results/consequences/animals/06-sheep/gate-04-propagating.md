# Gate 4 — Propagating (sheep)

Grazing pressure, copper dosing, disease and predation reach the lamb crop, neighboring paddocks and herds, guardian dogs, fence/water, crew, buyers and processors through real coupling.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Overgraze, dose the wrong mineral, mix sick and clean pens, drop guardian coverage | Graze, mineral, movement and predation tool schemas |
| Registration/availability predicate | One flock shares paddock, guardian, water and crew; neighbour herds couple through the disease multiplier | `src/farmbench/engine/livestock-disease.ts#neighbourIntroductionMultiplier` |
| Handler | Night disease advance infects the whole herd with 14-day quarantine; movement certificates block escape | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` |
| Engine mutation | Overloaded pasture depletes forage and spills pressure into rest math; deadstock choice scales disease exposure | `src/farmbench/engine/grazing.ts#grazePaddock`, `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `#DISPOSAL_METHODS` |
| Scheduler/Night caller | Tick wires predation-hygiene multiplier times neighbour pressure into the disease draw for every herd | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | Lamb crop rides the ewe herd's health/disease; ewe replacement carries quarantine and withdrawal stamps | `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` (material-vector episodes) |
| Observation/alert | Predation and infection notices name affected herds, paddocks and the enabling control | `src/farmbench/engine/predation.ts#predationAlerts`, `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Cull, depopulate, guardian restore and hygiene rounds apply flock-wide with bounded cost | `src/farmbench/engine/predation.ts#installPredatorControl`, `#checkBarnHygiene` |
| Buyer/disposal gate | Rejected cull/wool lots reach buyers and processors through the shared refusal path | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#cullSettlementCents`, `#auctionSale` |
| Ledger/NAV settlement | Cross-entity fines (MMP, inspection) and indemnity post once per liable party | `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`, `#recordViolation` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
