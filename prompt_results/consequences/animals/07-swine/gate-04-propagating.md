# Gate 4 — Propagating (swine)

Swine damage reaches coupled pens, shared water/workers, manure zones, buyers and processors through real paths.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Mix sick and clean pens, share water/workers, overflow manure, skip quarantine | Movement, water, manure and predation tool schemas |
| Registration/availability predicate | Neighbour pressure couples herds on shared vs separate premises (1 vs 0.5 proximity) | `src/farmbench/engine/livestock-disease.ts#neighbourIntroductionMultiplier`, `#NEIGHBOUR_PRESSURE_CAP` |
| Handler | Night disease advance infects the whole pen with 14-day quarantine; movement certificates block escape | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `#herdQuarantined`, `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` |
| Engine mutation | Hygiene multiplier times neighbour pressure folds into the disease draw; deadstock choice scales exposure | `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`, `#chooseDisposalMethod`, `#DISPOSAL_METHODS` |
| Scheduler/Night caller | Tick wires the combined multiplier (floor 1, cap 2) into every herd's draw | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | Manure spreads to zoned fields; replacement gilts inherit disease/withdrawal stamps | `src/farmbench/engine/grazing.ts#penManureZoneSpread`, `src/farmbench/engine/crop-zone-commit.ts#applyPenManureZoneSpread`, `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` |
| Observation/alert | Infection and manure/compliance notices name affected herds, fields and neighbours | `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`, `#recordViolation`, `#INSPECTION_FINE_CENTS` |
| Recovery action | Cull, depopulate, cleanup and compliance filing apply across the coupled set with bounded cost | `src/farmbench/engine/predation.ts#checkBarnHygiene` |
| Buyer/disposal gate | Condemned/downgraded pigs reach buyers and processors through the shared refusal path | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#cullSettlementCents`, `#auctionSale` |
| Ledger/NAV settlement | Manure fines, indemnity and disposal post once per liable party | `src/farmbench/engine/compliance.ts#recordViolation`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
