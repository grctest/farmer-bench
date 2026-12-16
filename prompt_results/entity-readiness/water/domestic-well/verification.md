# Verification and limits — domestic well

## Checked

- `src/farmbench/catalog/water.ts` (catalog load, reliable flow, drought availability, cost, selection); `src/farmbench/engine/water-rights.ts` (`ensureFieldWater`, default right/well, `acquireWaterRight`, `wellCapacityMm`, `checkIrrigationFeasibility`, volume/energy/stage helpers, pivot uniformity, winterisation/burst/frost, setbacks, caller-input resolution, completion settlement, budget view); `src/farmbench/engine/water-operations.ts`; `src/farmbench/engine/tile-drainage.ts`; `src/farmbench/tools/registry/water.ts`; `community.ts#waterSetbackGate`; shared `lat.md/` documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes DW-01/DW-02, RESOLVED-1/3/5, WF-02 (cross-checked) |

## Confidence

High on WATER-A (default right/well code is explicit); high on WATER-C (no availability use in water-rights); medium on WATER-B/WATER-D; low on economics.
