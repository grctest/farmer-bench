# Stage 12 — Economics, profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day season through logistics wages, freight, fuel,
payroll penalties and comp against grain actually delivered and settled. Repeat
a second season to prove skill, CDL, fuel and compliance state persist, and
prove guard paths fail safely. Report technical support and economic viability
separately.

## Economics (source arithmetic — not a simulation)

- Wage band `logistics`: 1700–3000 c/hr. At a 2000 c/hr hire, 2 h per active
  order tick → ~4,000 c per order-phase tick, plus any overtime premium.
- Freight: `distanceKm × loads × 185 c/km`. Elevator (18 km), 1 load = 3,330 c;
  a 2-load haul = 6,660 c.
- Handling: `ELEVATOR_HANDLING_CENTS_PER_BU` per delivered bushel.
- Queue idle: `queueIdleCostCents(waitHours)` charged at settlement.
- Payroll late penalty and comp premium post separately.
- Hired-hauling remains distinct from CONTRACTOR quoting
  (`hire-contractor.ts`, `operatorId: 'CONTRACTOR'`).

## Invariants

- `assertStateInvariants` runs at tick end and validates worker id uniqueness,
  seam shape (`cdlExemptMiles` ≤ 149, `haulReview` shape), and the haul/lot
  references.
- A rejected activation returns the pre-call state; freight is not posted.
- Payroll caps at `wagesPayableCents`; NAV obligations include unpaid wages and
  withheld escrow once.

## Repeatability (static)

- Second haul uses a fresh booking and unique order/receipt ids.
- Worker state (skill, certs, specialty, wage, fatigue) persists in
  `state.labour`; no per-diem or hidden transport cost is added.
- A fixed-seed 365-day run was **not** executed in this pass.

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Ledger reconciliation by construction | `haul_load`, `settle_elevator`, `pay_payroll` | source-verified | Pass |
| NAV includes wage liabilities | `scoring.ts#outstandingObligationsCents` | source-verified | Pass |
| Invariants cover worker seams | `invariants-foundation.ts` | source-verified | Pass |
| Second-cycle ids distinct | `haulReceiptLotId(order.id)` | source-verified | Pass |
| Guard paths fail safely | activation/scheduler | source-verified | Pass |
| 365-day profitability | — | not run | **Not established** |
| Runtime behaviour re-probed | — | not run | **Not verified** |

**Stage verdict: Technically supported (static); economic viability not established.**
