# Stage 1 — Orientation

Purpose: check the agent can plan around a supply cut. **Verdict: partial — finding M3**

## Design intent

`lat.md/land-water.md#Water rights` and `lat.md/weather.md#Climate regimes`. [committed-artifact]

## Source verification

- `registry/water.ts:110-163` computes severity and catalog `sources[]` with availabilityFactor/capacityLpm.
- `registry/water.ts:164-199` returns raw water state, rights remaining litres and field window advice.

## Runtime probe

- No `wellCapacityMm` or `irrigationEnergyCostCents` call in the status tool (direct grep). [source-verified]

## What works

Drought severity and source availability/recommendation are published when a catalog is present.

## What is broken or missing for an AI agent

No top-level severity, purchased-well discounted capacity or energy preview (M3).

## How to fix

Add those fields using the settlement helpers (M3).

## Evidence

[source-verified].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Water readout exists but omits discounted capacity/energy (Medium). Open lens-level caveats: Medium get_water_status omits discounted capacity and energy (see findings-and-fixes.md).
