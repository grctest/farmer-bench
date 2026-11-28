# Stage 5 — Credit timing

## Contract

The nitrate credit must be computed and applied only after the result is available.

## Implementation and live-caller chain

`soilTestNitrateCredit` (`soil-test.ts:461-502`) attenuates by a 30-day half-life during active growth. `soil_test.invoke` (`field-work.ts:863-907`) computes it but applies `applyNutrientFlux` only inside the same call, gated on `resultsAvailable = soilTestResultAvailable(test, state.clock)` — which is false for a fresh test because turnaround is at least one business day. No tick system reads `field.soilTests` (`tick.ts:26-43` system list; only `crop-completion.ts:1741` reads `availableAt`).

## Evidence

- **source-verified:** `field-work.ts:863-907` plus absence of any late consumer in `engine/`.
- **runtime-probed:** seed 1 submit → `appliedNitrateCreditKgHa:0`; later `get_soil_report` shows a computed credit but no state mutation.

## Verdict

**Broken — [S1](findings-and-fixes.md):** the application branch is effectively dead. The credit is displayed and subtracted in an advisory band but never settles into soil N or cash.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
