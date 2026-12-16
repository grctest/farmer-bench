# Verification and limits — water-right acquisition

## Checked

- `src/farmbench/catalog/water.ts`; `src/farmbench/engine/water-rights.ts` (acquisition, defaults, feasibility, volume/energy/stage, hazards, setbacks, settlement, budget view); `water-operations.ts`; `tile-drainage.ts`; `tools/registry/water.ts`; shared `lat.md/` documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt caveats WRA-01..WRA-03, WF-01/WF-02 (cross-checked) |

## Confidence

High on WATER-A/C; medium on WATER-B/D; low on economics.
