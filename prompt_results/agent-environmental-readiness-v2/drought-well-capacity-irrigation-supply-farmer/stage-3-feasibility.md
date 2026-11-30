# Stage 3 — Feasibility

Purpose: check a valid right can still lose to a dry well. **Verdict: working with defect M2**

## Design intent

`lat.md/land-water.md#Water rights` (well capacity and feasibility). [committed-artifact]

## Source verification

- `water-rights.ts:360-489` gates burst, right acreage, right volume and discounted capacity.
- `water-rights.ts:464-467` subtracts pumped-today litres from `wellCapacityMm`.
- `field-work-irrigation-gates.ts:70-82` passes state severity and returns `feasibility.data` unchanged (M2).

## Runtime probe

- wellCapacityMm with severity 1 is 25% lower than severity 0. [runtime-probed]

## What works

A right-holding farm is genuinely refused when requested mm exceeds discounted remaining capacity.

## What is broken or missing for an AI agent

No enabling tool on refusal (M2).

## How to fix

Add enabling tool and event-expiry disclosure (M2).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: checkIrrigationFeasibility (:360) refuses over-capacity passes; enabling tool missing (Medium). Open lens-level caveats: Medium WELL_CAPACITY_EXCEEDED refusal carries no enabling tool (see findings-and-fixes.md).
