# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward mitigation and punish neglect?

## Design intent

The lens asks for committed seasonal evidence that flood response changes cash, condition and NAV.

## What works (source-verified)

- Incident costs, nightly losses and asset damage are real mutations, so mitigation can in principle be priced.

## What is broken / missing for an AI agent

- **F-01 (High):** `machineLens` (`lifecycle-drivers-environmental.ts:457-471`, id `:954-960`) is a 1-day condition proxy; no flood, incident or response is exercised. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`).
- Combined with one-shot losses (F-03) and one-night protection (F-04), neglect is under-penalized and mitigation under-rewarded.

## How to fix

Add a 365-day `flood_response` driver with mitigation and neglect arms, after fixing per-night loss accrual and through-window protection.

## Previously-reported-now-fixed

None fully fixed; F-04 partially mitigated by new `floodProtectedThroughDay`/`lastFloodDamageEventId` fields but still reproduces.
