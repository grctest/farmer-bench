# Stage 4 — Harvest-grade gate

**Verdict: Inconsistent: buffer at plant/kill, not at harvest.**

## Design intent

`lat.md/crops.md#Yield and harvest` expects frost before harvest to downgrade grade and price.

## Traced caller chain

`frostHarvestGate({cropId, forecastMinC, override})` (`weather.ts:1203`) at `registry-work-order-harvest.ts:442-448` and `registry-work-orders.ts:449-452`.

## What works (evidence)

- [source-verified] The gate can require an override and price risk into lot value (`crop-completion.ts:2116-2168`).

## What is broken or missing for an AI agent (evidence)

- [source-verified] `frostHarvestGate` accepts `protectedBufferC` but both call sites omit it; frost grade is a value haircut, not a visible grade downgrade; `frostDamagePct` absent from harvest report.

## How to fix

- Pass `frostBufferC(field)` at both harvest call sites; add a frost grade band and report the factor.
