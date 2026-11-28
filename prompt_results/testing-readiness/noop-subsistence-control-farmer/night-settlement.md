# Night settlement

Checks that household draw, insurance, payroll, tax, obligations, upkeep and interest post exactly once per night, and that an idle agent can see them.

## Documented intent
- `lat.md/finance-night.md` (ordered Night passes), `lat.md/finance.md` (obligations/tax), `lat.md/machinery-labor.md` (upkeep accrual).

## Current source
- `createFinanceSystem` runs the ordered Night modules including `upkeepReserveNight`. `[source-verified]` (`engine/finance-system.ts:43,140`; `finance/obligations-night.ts:496`).
- `buildObservation.activity.postings` is keyed to the current phase's day log. `[source-verified]` (`engine/observe.ts:2212–2213,2770–2771`).

## Finding
- **NP-3 (still open, Medium):** after Night, an idle (morning-phase) observation reports no activity postings although Night passes posted them, so "no liability" cannot be distinguished from "pass never ran". `[source-verified]`.

## Verdict
Settlement execution: **pass**. Idle observability: **gap**.
