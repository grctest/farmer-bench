# Verification and limits — flower field zones

## Checked

- `src/farmbench/engine/crop-zones.ts` (GDD tables and fallbacks, `microclimateForField`, harvest/zone paths), `src/farmbench/engine/crop-completion.ts:1436`, `field-zones.ts`, `field-history.ts`, `zone-fanout.ts`, `crop-zone-commit.ts`, `flower-contract.ts`, `flower-quality.ts`, `scheduler/work-orders.ts`, `tools/work-order-label-checks.ts`, `observe.ts`, `state/invariants.ts`, `lat.md/flowers.md`, shared `lat.md/` documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, `realism_v1`, `--cellM 10`, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes F-07/F-08/F-11/FFZ-01/FFZ-03 (cross-checked) |

## Confidence

High on F-11a and FFZ-03 (direct table/function reads); high on FFZ-01 (call-site grep); low on economics.
