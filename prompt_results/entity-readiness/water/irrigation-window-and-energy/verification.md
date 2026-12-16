# Verification and limits — irrigation window and energy

## Checked

- `src/farmbench/engine/water-rights.ts` (stage weights/window, volume, energy, tariff, feasibility, hazards, setbacks, settlement, budget view); `src/farmbench/engine/weather.ts#cropCoefficient`; `agronomy.ts#etWaterQualityCounterfactual`; `water-operations.ts`; `tile-drainage.ts`; `catalog/water.ts`; shared `lat.md/` documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes IEW-01..IEW-03, WF-01 (cross-checked) |

## Confidence

High on the stage-weight and energy formulas; high on WATER-A/C; low on economics.
