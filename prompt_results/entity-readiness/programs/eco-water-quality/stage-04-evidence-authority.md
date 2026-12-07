# Stage 4: Evidence authority

`verifyEcosystemCreditsFromState` must derive verification from a persisted soil-test record and reject hand-built `practiceVerified` or `loggedActions` flags.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Verify tool | `verify_ecosystem_credits`; schema has no `practiceVerified` | `tools/registry/advanced-systems.ts:1705-1725` | source-verified |
| Handler | evidence from args -> `verifyEcosystemCreditsFromState` | `tools/registry/advanced-systems.ts:1726-1782` | source-verified |
| State verifier | evidence, field/practice, stacking, soil-test, one-year credits | `engine/ecosystem-markets.ts:498-578` | source-verified |
| Evidence binding | field exists, acres <= field, actions agent-filed for that field | `engine/ecosystem-markets.ts:200-226` | source-verified |
| Soil-test requirement | `evidenceKind === 'soil_test'` requires `filedSoilTestForYear` from state | `engine/ecosystem-markets.ts:331-342`, `449-461` | source-verified |
| Soil-test settlement | `settleSoilTestNitrateCredits` applies credit once | `engine/soil-test.ts` (see information-programs doc) | source-verified |
| One-year dedupe | `lastVerificationYearIndex === yearIndex` returns unchanged | `engine/ecosystem-markets.ts:466-468` | source-verified |

## Trace
The tool never accepts a `practiceVerified` boolean. For water quality the engine additionally requires a current-year, available soil-test record for the claimed field; a missing soil test yields `missing_soil_test` and a rejected record with zero credits. `loggedActions` are cross-checked against the persisted operations log (`filedByAgent`, action, target field), so a hand-built action list that is not backed by filed operations is rejected with `invalid_evidence`.

## Gate classification
- Exposed/Reachable/Executed/Effective: **pass** for evidence authority.
