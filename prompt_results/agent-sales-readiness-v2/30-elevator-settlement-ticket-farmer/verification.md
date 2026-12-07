# Verification - 30

## Fixed evidence setup

- Seed: 42. Ruleset: current. Scenario: "standard diversified farm". Horizon: 365 days.
- No harness run. Runtime behaviour **not re-probed**.

## Verified (source-verified)

- `settle_elevator` is one registered tool (logistics order 54) and reaches cash.
- `buildSettlementTicket` is called by the settle handler with real lot fields (logistics.ts:1942).
- Ticket net is reconciled to the ledger cash delta and fails closed on variance (1944-1967).
- `inspectionDefectReveal` is consumed by a real grade downgrade and a ticket dockage line (1683-1705, 1834, 1939).
- `gradeDiscountFromPriceCents` is on the live settlement path (1839, 1067).
- Bin mixing changes the effective grade (1694).
- Caller `priceCentsPerBu` is ignored/echoed (1548, 2050).

## Not verified

- Mycotoxin dockage to cash (source shows it is absent; E30-4).
- End-to-end 365-day cash/NAV.

## Queries used

- `buildSettlementTicket|elevatorSettlementCents|inspectionDefectReveal|elevatorQueueThroughput` in elevator.ts
- `gradeDiscountFromPriceCents` across src
- `inspect` in logistics.ts
- `deliveryEnforcement|applyDeliveryWindowMisses` (cross-checked while reading)

## Evidence-class summary

- source-verified: 10.
- committed-artifact: 2 (authority-map legacy note; README baseline).
- runtime-probed: 0.

## Verdict

Overall **Partially functional**. Technical: ticket and most deductions settle correctly. Economic: mycotoxin dockage advertised but not charged; bin mixing double-counted.
