# Stage 3: Evidence authority

`verifyEcosystemCreditsFromState` must read persisted evidence and reject hand-built `practiceVerified` or `loggedActions` flags.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Verify tool | `verify_ecosystem_credits` (`*`) with schema `recordId`, `fieldId`, `field_id`, `loggedActions`, `practice`; no `practiceVerified` arg | `tools/registry/advanced-systems.ts:1705-1725` |
| Handler | builds evidence from args, calls `verifyEcosystemCreditsFromState` | `tools/registry/advanced-systems.ts:1726-1782` |
| State-bound verifier | validates evidence, field/practice, stacking, soil-test/imagery, one year of credits | `engine/ecosystem-markets.ts:498-578` |
| Evidence binding | field must exist, acres <= field acres, each logged action must be agent-filed in `operationsLog` for that field | `engine/ecosystem-markets.ts:200-226` |
| Required actions | `cover_crop -> plant` | `catalog/ecosystem-markets.ts:20-26`; `engine/ecosystem-markets.ts:229-239` |
| Evidence kind (carbon) | `measurement: model -> operations_log` | `engine/ecosystem-markets.ts:323-329` |
| One-year dedupe | `lastVerificationYearIndex === yearIndex` returns record unchanged | `engine/ecosystem-markets.ts:466-468` |

## Trace
The tool never accepts a `practiceVerified` boolean. It constructs `{fieldId, loggedActions, practice}` and the engine checks each logged action against the persisted operations log (`filedByAgent`, matching `action` and `targetId`), that the field exists and can hold the acreage, and that the practice matches the record. Carbon uses `operations_log` evidence, so a hand-built flag list that is not backed by a filed operation is rejected with `invalid_evidence`.

The `loggedActions` values are still caller-supplied; the integrity depends entirely on the operations-log cross-check, which is present for this path.

## Gate classification
- Exposed/Reachable/Executed/Effective: **pass** for evidence authority.
