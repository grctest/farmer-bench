# Stage 7 — Profit and repeatability

**Verdict: not functional (technical).** A second refill/delivery/burn cycle cannot be completed from yard stock because delivered lots are ungraded. Economic viability is not established.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Repeatable cycle | fail | first cycle works from opening diesel (`scenario.ts:614` stamps `fuelGrade: 'summer'`); later cycles draw the delivered lot, which has no grade, and `refuel` returns `VALIDATION_ERROR` (machinery-logistics.ts:1062-1077) | source-verified |
| Dry-tank recovery | partial | a dry machine pauses its order; recovery requires a successful refuel, which the yard path blocks (pump path still works at +20 c/L premium, `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`) | source-verified |
| Guard paths fail safely | pass | rejection returns the original state (no mutation before the grade check) | source-verified |
| 365-day terminal state | not probed | no authorized fixed-seed run | not re-probed |
| Economic viability | not established | no runtime evidence; persona profitability is neither proven nor disproven | not verifiable |

## Trace

- Fuel expense account: work-order burn debits `fuel`; pump purchases debit `fuel_expense`; yard deliveries debit `prepaid_expenses` then `inventory`.
- Inventory/NAV: diesel lots are assets; undrawable delivered lots inflate inventory NAV without being usable.
- Stalled-work cost: dry orders pause until refuel; the pause path is observable but the refuel recovery is blocked for yard fuel.
- Exact symbols: `refuelToolEntry`, `consumeDiesel`, `persistedFuelGrade`, `deliverDueFuel`.

## Notes

- The one recovery path left open is the elevator pump (`source: 'pump'`), which does not persist a lot or grade and charges `dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`. That keeps the persona technically playable at a premium but defeats the bulk-tier/delivery edge entirely.
- No seed establishes profitability; per the audit contract, generic reference profitability is not persona profitability.
