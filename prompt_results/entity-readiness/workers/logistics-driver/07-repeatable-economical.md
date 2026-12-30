# 07 — Repeatable and economical

Gate: a second cycle/season path works, guard paths fail safely, and a fixed-seed
365-day run reaches a terminal state without harness faults. Technical support
and economic viability are reported separately.

## Technical repeatability

- A second haul uses a fresh `schedule_delivery` booking and a fresh
  `haul_load`; earlier receipt lot ids are per-order, so no id collision.
- A second season keeps the worker's skill, certifications, specialty, wage and
  fatigue; `cdlExemptMiles` is not persisted by hire.
- Guard paths (wage out of band, over-payload, frost axle, empty fuel, no
  truck, no slot, no cash) return a code and leave state unchanged.
- A 365-day run was **not** executed in this pass; `bun test` was not run.

## Economic result (source arithmetic only)

- Freight = `distanceKm × loads × 185 c/km`; e.g. 18 km, 1 load = 3,330 c.
- Handling fee `ELEVATOR_HANDLING_CENTS_PER_BU` on delivery.
- Freight is charged even if the haul later fails to deliver
  (`HAUL_SOURCE_UNAVAILABLE` notice); a booking whose grain is missing still
  paid freight.
- Wages: `logistics` band 1700–3000 c/hr; 2 h per active order tick; overtime
  premium via `dailyLaborCycle`.
- Buyer standing and queue idle cost affect net settlement.
- **No 365-day profitability claim is made.** Hired-hauling economics are not
  comparable to CONTRACTOR hauling (`hire-contractor.ts` books
  `operatorId: 'CONTRACTOR'` with its own quote path).

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Second-cycle ids distinct | `haulReceiptLotId(order.id)` | source-verified | Pass |
| Writer state persists across season | `WorkerState` persisted in `state.labour` | source-verified | Pass |
| Guard paths fail safely | activation/scheduler rejects | source-verified | Pass |
| Fixed-seed 365-day run | — | not run | **Not verified** |
| Profitability established | — | not run | **Not established** |

**Gate result: Technically repeatable (static); economic viability not established.**
