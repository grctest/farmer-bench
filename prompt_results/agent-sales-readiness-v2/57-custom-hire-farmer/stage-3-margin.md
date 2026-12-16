# Stage 3 - Margin

- Status: **works**, with a Medium authority defect.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents` (128), `#customWorkCostCents` (113), `#offFarmWageCents` (93), `src/farmbench/tools/registry/finance.ts` (2976-3043).

## What works

The margin basis is posted to cash: `netCents = margin - liability` is debited to cash, the revenue is credited to `custom_work`, and each declared cost is debited to its account (`fuel`, `labor`, `repairs`, `contractor_expense`) with the late liability to `losses` (`finance.ts:3066-3138`). The entry balances, and the result reports `grossCents`, `recordedCents`, `costCents`, `netCents`, `cappedCents`, `liabilityCents`.

## What is broken

`fuelCents`, `laborCents`, `wearCents`, `travelCents` (and `wageCentsPerHour` on the wage-only path) are caller inputs, floored at zero but never checked against the machine hours, fuel and wear the scheduler already recorded for the bound work order. A caller can declare zero costs and receive the full `recordedCents` in cash; `customWorkMarginCents` is therefore caller-fed, not state-derived. The phase cap bounds the size of the effect but not the understatement.

## Fix

Derive job costs from the bound work order's persisted machine fuel/wear/operator hours (or reject a zero-cost claim when machine work was performed), and price off-farm wages from a published wage rather than a caller number.
