# Stage 3 - Conservation gate (`eqip`)

Whether `evaluateExtendedProgram` checks eligible practice and field state from
stored evidence. Evidence setup: seed 42, ruleset `standard`, opening scenario
"standard diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Conservation requirement | `conservationRequired: true` for EQIP | `registry/programs.ts:154` | source-verified |
| Conservation input at claim | `!(compliance violations kind 'crp_planting')` | `registry/programs.ts:990-994` | source-verified |
| Gate in the evaluator | `CONSERVATION_NONCOMPLIANCE` when not compliant | `programs.ts#evaluateExtendedProgram` (`:601-603`) | source-verified |
| Other violation kinds | do not block EQIP | `registry/programs.ts:990-994` | source-verified |
| Field evidence | field must exist and acres <= field.acres | `registry/programs.ts:848-884` | source-verified |
| Practice evidence | completed work orders on the field or recorded practice cost | `registry/programs.ts:822-838`, `:923-939` | source-verified |
| Service-factor authority | `fieldInfrastructureServiceFactor` has **no EQIP caller** (only its own module) | `engine/infrastructure-service.ts:227`, `:265` | source-verified |
| State-bound practice cost | `program_practice_cost:` entries - **no writer exists in source** | `programs.ts:189-245`; `registry/programs.ts:310-330` | source-verified |
| Work-order cost | all completed work orders on the field, any operation | `registry/programs.ts:362-382` | source-verified |
| Fallback cost | `acres x rateCentsPerAcre` flagged `costBasisIsFallback` | `registry/programs.ts:401-437`, `:1119-1130` | source-verified |

## Trace

The evaluator's conservation gate is real but narrow: only `crp_planting` violations are considered, so a farm with other serious compliance violations can still receive EQIP. The field/acre checks are state-bound.

The practice condition is only loosely state-bound. The preferred "state-bound practice cost" basis is unreachable because nothing writes `program_practice_cost:` entries. The next basis sums expense debits from **every** completed work order on the field, regardless of operation or practice - a completed planting order can therefore justify an EQIP claim for an unrelated practice. If no work order cost is found the handler falls back to a synthesized `acres x 3,800c` cost and still pays 50% of it, flagged but paid.

`fieldInfrastructureServiceFactor`, named in the prompt's implementation notes as the service authority for practice condition, is not called anywhere in the EQIP path (EQ-05).

## Gate classification

- **Effective: partial** - conservation is real but narrow; practice evidence is over-broad.
- **Observable: pass** - the fallback basis is disclosed in the result.
