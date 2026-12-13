# Stage 4 - Finance close

`src/farmbench/engine/finance-system.ts#createFinanceSystem` (`finance-system.ts:142-...`).

## Wiring

- Registered in the standard set (`src/farmbench/engine/systems.ts:216-230`) and runs only at Night (`finance-system.ts:150-154`).
- Canonical order puts `labor` (and therefore delegation, performance and payroll accrual) before `markets` and `finance` (`tick.ts:33-50`); `runTick` validates the order on every tick (`validateSystemOrder`, `tick.ts:144-165`), so a reordered assembly throws rather than settling differently.
- The finance Night sequence is fixed: community complaints, financial lifecycles, structures wear, insurance billing, payroll penalty, insurance settlement, tax audit (ordering depends on day 365), rent, patronage, theft, grants, inspection lottery, disposal, CRP, machinery lease, property tax, upkeep reserve, notices, interest, sweeps, consultation, advice, manure, market rhythm, inventory carry, strip trials, covenant/insolvency finalization (`finance-system.ts:171-205`).
- `payrollPenaltyNight` reads the `labour` state that the labor system just updated in the same tick (`labor-system.ts:1130-1150` writes `payrollOverdueDays`; finance runs later).

## Does it settle only after the labour/delegation passes?

Yes by tick order: labor runs at index 9, finance at index 13 (`tick.ts:33-50`), and the order is asserted, not conventional. Within labor, payroll accrual happens after delegation.

## What works

The fixed order is a runtime contract, and the finance pass consumes the updated labour state rather than a stale copy.

## What is missing

- The pass order inside `finance-system.run` is a long hard-coded sequence with no per-pass idempotency key beyond each pass's own logic; a thrown pass aborts the rest of the Night (the exception propagates through `runTick` to the dispatcher's HARNESS_ERROR path). That is fail-loud, but it means one finance defect blocks all later passes with no partial-close record. Low, noted for completeness.
