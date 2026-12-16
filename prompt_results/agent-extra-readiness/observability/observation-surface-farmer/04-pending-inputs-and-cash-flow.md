# Stage 4 - Pending inputs and cash flow

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `pendingInputs` is published on every observation (observe.ts:4389): paid-but-
  undelivered input orders with their due day, so an agent does not plant before
  seed arrives (`lat.md/tools.md#Observations`; engine side
  `src/farmbench/engine/input-market.ts#inputMarketObservation`).
- `cashFlow` is published (observe.ts:4388) from the scheduled-payables view
  (`upcomingObligationItems`), the same items the `get_upcoming_obligations`
  tool aggregates, so the payable wall is visible without a tool call
  (`lat.md/finance.md#Obligations, tax, and bankruptcy`).
- `finance` carries cash, debt, operating line and NAV
  (observe.ts:4390-4401).

## What is broken or missing

- `cashFlow` is a short horizon view (the observation keeps obligations and
  scheduled items within three days per `lat.md/tools.md#Observations`), while
  named contract deadlines are on the 60-day horizon in `deadlines`; the two
  horizons are not labelled differently in the payload.
- Pending input rows do not name the enabling tool for a late delivery.

## Fix

- Label each horizon (`cashFlow.horizonDays`) and attach `enablingTool:
  'get_upcoming_obligations'` / `'order_input'` to the respective rows.
