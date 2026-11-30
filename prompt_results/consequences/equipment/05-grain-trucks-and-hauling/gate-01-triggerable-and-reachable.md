# Gate 1 — Triggerable and reachable

Public haul, booking, maintenance and Night paths reach every delay, overload, contamination, road, breakdown, crash/spill and safety case for both grain trucks.

## Trace

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action/schema | haul/booking/maintenance tools registered; schemas validated | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` / haul order state |
| Availability predicate | Serviceable truck + CDL/qualification gate before bind | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` / truck slot state |
| Handler | Work-order handler routes haul/transport/binding | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` / order state |
| Engine mutation | Load gate, distance basis, settlement effects | `src/farmbench/engine/crop-haul.ts#haulLoadGate` + `#recordedHaulDistanceKmBasis` / persisted order+lot |
| Scheduler/Night caller | Capacity + fleet Night pass charge road km, fuel, wear, fire/spill | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` + `#roadHaulBurnL` / fleet state |
| Persisted state | Truck condition/fuel, order, `L-<order.id>-ELEV` lot, elevator receipt | `src/farmbench/engine/elevator.ts#truckLoadsForBushels` / inventory lots |
| Observation/alert | Payload/axle/CDL, breakdown, delivery, lot-quality notices | `src/farmbench/engine/observe.ts#buildObservation` / notices with enabling tool |
| Recovery action | Split load, repair, refuel, clean, rebook, second truck/hire | `src/farmbench/engine/machinery.ts#repairMachine` + `src/farmbench/engine/shop.ts#openRepairJob` / shop state |
| Buyer/disposal gate | Elevator receipt + grade/quality gate; resale/collateral quote | `src/farmbench/engine/elevator.ts#assertLotSaleable` + `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` / sale state |
| Ledger/NAV settlement | Fee, fuel, labor, receivables, NAV post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` + `src/farmbench/engine/scoring.ts#computeNav` / ledger+NAV |

Verdict: PASS.
Evidence class: source-verified (no runtime probe; no tests/lint/typecheck/lat-check run).
