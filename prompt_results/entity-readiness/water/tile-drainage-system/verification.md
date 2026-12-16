# Verification and limits — tile drainage system

## Checked

- `src/farmbench/engine/tile-drainage.ts` (defaults, validation, install, effective coefficient, drainage, waterlogging/trafficability, decay, maintenance, blowout/repair, waterway, Night effects); `src/farmbench/tools/registry/field-work.ts#install_tile`; `src/farmbench/tools/registry/infrastructure.ts#repair_tile`; `src/farmbench/tools/registry/observability.ts:2512`; `src/farmbench/engine/scoring.ts` (no tile bucket); `src/farmbench/engine/observe-alerts.ts:1262`; `agronomy-field-weather.ts#blowoutProbabilityForField`; shared `lat.md/` documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt caveats TD-01..TD-05, WF-02 (cross-checked) |

## Confidence

High on TD-01 (no scoring bucket) and TD-05 (handler ignores args); high on TD-02 (alert loop); medium on TD-04 (Night posting not read line by line).
