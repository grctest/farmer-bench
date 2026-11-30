# Gate 01 — triggerable-and-reachable

Triggerable and reachable — the omission, delay, overload, contamination, weather exposure or failure can actually occur through public tools, work orders, scheduler/Night systems or persisted state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Haul work orders; logistics booking; market-channel booking; maintenance/Night paths | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`; `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` |
| Registration/availability predicate | Haul load gate codes + CDL/roadside + compliance verdicts gate dispatch | `src/farmbench/engine/crop-haul.ts#haulLoadGate`; `#HaulLoadGateCode` |
| Handler | `applyHaulWorkOrder` settles load, distance, handling fee and receipt | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` |
| Engine mutation | Payload/GVW/axle check, frost-restriction check, distance basis, bushel-to-load conversion | `src/farmbench/engine/elevator.ts#TRUCK_PAYLOAD_SHORT_TONS`; `src/farmbench/engine/calibrated-livestock.ts#axleLimitLb`; `#springFrostRestrictionsActive`; `src/farmbench/engine/crop-haul.ts#recordedHaulDistanceKmBasis` |
| Scheduler/Night caller | Scheduler haul/transport_machine dispatch + operator qualification + capacity slots | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `#operatorQualifiedForOperation`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Persisted state | Truck ids (machineId + equipmentId), condition/fuel/service, source lot, destination booking, received `L-<order.id>-ELEV` lot | truck + order + `L-<order.id>-ELEV` receipt state |
| Observation/alert | Load-gate refusals, fuel/service/calibration, breakdown, delivery, lot-quality, road/entrance observations | haul/delivery/road observations with `enablingTool` |
| Recovery action | Split load, thaw wait, repair/refuel/clean, rebook, second truck, custom haul, dry/dispose | `src/farmbench/engine/machinery.ts#repairMachine`; `src/farmbench/engine/shop.ts#openRepairJob` |
| Buyer/disposal gate | Elevator receipt + grain sale gates + truck `machineSaleQuoteCents`/auction/collateral | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Lot transfer, handling fees, cash/receivables/liabilities post once; NAV recomputed | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partially functional

Evidence class: source-verified
