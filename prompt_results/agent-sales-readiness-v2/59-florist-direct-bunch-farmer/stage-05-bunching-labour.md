# Stage 5 - Bunching labour

Is `directLabourCostCents` posted against cash, and does `DIRECT_LABOUR_CENTS_PER_HOUR` trace to a
loaded wage?

## Gate verdict

**Fully functional** that labour is posted; the wage is a live but provisional literal.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Constant | 1,800 cents/hour | `src/farmbench/engine/direct-channels.ts:11-12` | source-verified |
| Cost helper | `minutes * qty * hourly / 60` | `direct-channels.ts:129-144` | source-verified |
| Caller | `labourCents = directLabourCostCents(labourMinutes, quantity)` | `src/farmbench/tools/registry/market-channels.ts:1138-1139` | source-verified |
| Cash gate | rejects `INSUFFICIENT_FUNDS` if labour > cash | `market-channels.ts:1140-1146` | source-verified |
| Posting | `labor` debit / `cash` credit | `market-channels.ts:1163-1189` | source-verified |
| Catalog minutes | 2 min/bunch | `src/farmbench/catalog/data/markets/markets.json:110` | source-verified |
| Doc basis | $18/h stated in design doc | `lat.md/marketing-channels.md:31` | source-verified |

## What works

- Labour is a real cash cost, charged after a cash solvency check, not a display number.

## What is broken

- The hourly figure is a hand-written provisional literal, not derived from payroll or a loaded
  wage (F59-05).

## Fix

Derive the hourly cost from the payroll/wage authority, or persist a calibration record with basis
and confidence.
