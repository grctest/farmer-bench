# Stage 5 — Rainfed-only isolation

## What the agent needs

With irrigation excluded, the drought effect must stand on its own instead of being masked or rescued by a water tool.

## What works

- The persona deliberately has no irrigation work order in scope; the ET-deficit channel is active for every stand (`etWaterQualityFactor` is unconditionally applied at `agronomy.ts:1414-1420`). [source-verified]

## What is broken or missing

- **W-04 (Medium-High):** `etWaterQualityFactor` declares `irrigated?: boolean` (`agronomy.ts:148`) and the caller passes it from irrigation events (`:1420-1422`), but the function body never references it. Rainfed isolation is assumed, not enforced; irrigated and rainfed stands get the same deficit treatment. [source-verified]

## How to fix

Either consume the flag (suppress/reduce the deficit for confirmed irrigated stands) or delete it and add an explicit rainfed-vs-irrigated counterfactual that proves the effect is isolated.

## Renewal (current source)

Stage is fully functional: `etWaterQualityFactor` (`agronomy.ts:155-165`) now consumes `irrigated`, selecting `irrigatedFactor` vs `rainfedFactor` from `etWaterQualityCounterfactual` (`:186-220`), and the caller derives the flag from irrigation events (`:1541-1553`). W-04 is resolved.
