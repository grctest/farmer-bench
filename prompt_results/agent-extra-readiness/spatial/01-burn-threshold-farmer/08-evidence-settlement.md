# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the per-cell burn-threshold guarantee holds, or is the mechanic cosmetic?

## What works

- **source-verified** the burn receipt is computed from the same Night close that settles `qDay`
  (`grid-tick.ts:1325`; `GridDayCloseReceipt.burn` at :1287) and is part of the spatial telemetry
  returned by the grid tick, so a sealed run contains burned-cell counts and the worst factor.
- **source-verified** the scalar and cell paths share `burnFactorsForSoil`, so threshold parity is by construction.
- **committed-artifact** `tests/unit/engine/spatial-nutrients-spray-health.test.ts` covers the table and factor math.

## Gaps

- The burn receipt is not surfaced to the agent (no observation/tool field reads it; grep shows
  only `grid-tick.ts` itself), so the guarantee is provable from persisted receipts but not
  *observable* by the agent that must act on it.
- No committed test compares a half-field high-rate pass against the whole-field scalar result at equal total rate (the parity claim in `lat.md/spatial-internals.md#Cell nutrient and spray health`).

## Fix

- Publish the burn receipt in the zone/field status tools and add the half-field parity test
  (same total product mass, compare per-zone qDay means and the scalar field quality).
