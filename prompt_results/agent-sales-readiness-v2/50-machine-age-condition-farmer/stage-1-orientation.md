# Stage 1 - Orientation

Question: does `buildObservation` surface engine hours, condition and full-condition value before a decision?

## What works

- `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:650+`) publishes per machine: condition, engine hours, out-of-service, maintenance status, hours until service, odometer and km until service, lease flag/expiry, fuel/cold regime.
- `buildObservation` publishes `assetSales.machines` with `quoteCents` (the realistic resale), `bookCents` and `enablingTool: sell_machine` (`src/farmbench/engine/observe-views.ts:1445-1455`), and auction listings carry `bookCents` plus a `grossEstimateCents`.
- The `sell_machine` payload reports `fullConditionValueCents`, `conditionAppliedCents` and `ageYears` at settlement (`src/farmbench/tools/registry/machinery.ts:1592-1612`).

## What is broken or missing

- Full-condition value is not itself in the observation slice; the agent can derive it only by calling the sale or reading the tool payload. Minor observability gap, not a settlement gap.
- The auction estimate and the direct-sale quote are computed from different bases (see 49) so "condition and hours" do not map to one displayed value.

## Fix

Add `fullConditionValueCents` and `ageYears` to the `assetSales.machines` observation slice; they are already computed by `machineSaleQuoteCents` inputs.
