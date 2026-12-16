# Verification and limits — river surface right

## Checked

- `src/farmbench/catalog/water.ts`; `src/farmbench/engine/water-rights.ts`; `water-operations.ts`; `tile-drainage.ts`; `tools/registry/water.ts`; `community.ts#waterSetbackGate`; shared `lat.md/` documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes RS-01/RS-02, WF-02, RESOLVED-1/2/4 (cross-checked) |

## Confidence

High on WATER-A and WATER-C; medium on WATER-B/WATER-D; low on economics.
