# Stage 3 — Leaf wetness

**Verdict: Functional but shallow.**

## Design intent

`lat.md/precision-agronomy.md#Pest pressure` expects humidity and rain to accumulate leaf-wetness hours.

## Traced caller chain

`leafWetnessHours` (`pests.ts:473`) → `stand.leafWetnessHours` → `diseaseInfectionPressure`.

## What works (evidence)

- [source-verified] `leafWetnessHours` computed from same-day rain and temperature and observed.

## What is broken or missing for an AI agent (evidence)

- [source-verified] Only current-day rain/tMin are used (`pests.ts:473-497`); no multi-day canopy duration; [runtime-probed] seed-1 mean ≈8 h, max 24 h.

## How to fix

- Add bounded consecutive-wet-day integration with a named band test.
