# Verification and limits — conservation easement

## Checked

- `src/farmbench/engine/land-enterprises.ts` (catalog, enroll, terminate, duty/Night, NAV bucket, alerts), `src/farmbench/engine/scoring.ts:822`, `src/farmbench/engine/events.ts` (`advanceLandEnterpriseNight`), `src/farmbench/tools/registry/land-enterprises.ts`, `src/farmbench/engine/agronomy.ts#cropFullyCommittedForField`, shared `lat.md/` documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt caveats CE-01..CE-05 (cross-checked) |

## Confidence

High on CE-01, CE-02 and CE-03 (direct code reads of the payment and NAV paths); medium on CE-04; no economic conclusion.
