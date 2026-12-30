# Stage 9 — Driver duties and interactions with crops, bins, machines and stakeholders

## Scope

Haul work reaches real state: grain moves from bin/field inventory to the buyer;
freight and shrink settle through the sale path; elevator queue wait delays the
receivable; fuel reserve debit persists. `buildObservation` reports driver skill,
CDL/exemption status, hours, fuel, load weight, queue wait and the next enabling
tool.

## Trace

- Grain movement: `crop-haul.ts#applyHaulWorkOrder` subtracts bushels from the
  source lot and mints the elevator receipt lot; carries moisture/grade/quality.
- Freight/shrink: `haul_load` posts freight; `settle_elevator` applies drying,
  shrink, grade, inspection dockage and queue idle cost; `buildSettlementTicket`
  reconciles to posted cash.
- Fuel: `roadHaulBurnL` + `postWorkOrderCosts` draws the truck tank from above
  the 5 L reserve; `usableFuelL` is persisted in the observation.
- Elevator queue: `unifiedReceivingQueue` + `elevatorQueueThroughput`; a full
  receiver returns `DELIVERY_DEFERRED`; queue idle cost is charged at settlement.
- Observation: `observe-views.ts` crew view publishes skill, CDL radius, hours,
  load weight, usable fuel, blocked hauls and `qualifiedOperations`.
- Queue wait is **not** on `activeLoad`; available via the elevator slice.

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Grain moves to buyer storage | `applyHaulWorkOrder` | source-verified | Pass |
| Freight/handling settle | `haul_load`, `settle_elevator` | source-verified | Pass |
| Queue wait/gate consequential | `DELIVERY_DEFERRED`, idle ledger | source-verified | Pass |
| Fuel debit persists | `roadHaulBurnL`, tank draw | source-verified | Pass |
| Observation discloses driver state | crew view | source-verified | Pass |
| Queue wait on active load | absent | source-verified | **Gap — LOG-08** |
| Weight uses crop test weight | 56 lb/bu | source-verified | **Fail — LOG-01** |

**Stage verdict: Fully functional (static), with observation and weight gaps.**
