# Regulator stages 4-5: spatial/setback interaction and reputation consequences

## Stage 4 - Spatial and setback interaction

`recordViolationReputation` (-12 severe, -4 otherwise) follows a compliance breach, as required. The regulator itself has no `distance_km`, `bearing`, `sensitive_crop` or `water_body` fields; those belong to neighbours (`lat.md/community-welfare.md:13`). Spatial setbacks (drift, water) that matter to the regulator are enforced by the compliance/waste paths, not by a regulator geometry.

| Item | Evidence | Class |
| --- | --- | --- |
| Hit magnitudes severe 12 / otherwise 4 | `src/farmbench/engine/reputation.ts:287` | source-verified |
| Called from filing sweep | `src/farmbench/engine/compliance.ts:444` | source-verified |
| Called from inspection lottery | `src/farmbench/engine/finance/compliance-night.ts:119` | source-verified |
| Called for application-record breach | `src/farmbench/engine/compliance.ts:564` | source-verified |
| Regulator has no neighbour geometry fields | `src/farmbench/engine/reputation.ts:461` | source-verified |

Verdict: **fully functional** as scoped. The prompt's spatial seam applies to neighbours/landlords, not to this reputation-only counterparty.

## Stage 5 - Reputation consequences

| Key | Writer | Evidence | Class |
| --- | --- | --- | --- |
| `regulator` | `recordViolationReputation` | `src/farmbench/engine/reputation.ts:281` | source-verified |
| `neighbour:<id>` | `recordCommunityReputation` | `src/farmbench/engine/reputation.ts:420` | source-verified |
| `processor` | `recordWelfareReputation` -> `recordProcessorStanding` | `src/farmbench/engine/reputation.ts:404` | source-verified |
| lessor id | `landlordReputationKey` | `src/farmbench/engine/reputation.ts:173` | source-verified |

A later interaction reads the updated standing: `getCounterpartyReputation(state, 'regulator')` is the read used by `regulatorComplianceFactor` (`src/farmbench/engine/buyer-standing.ts:84`) and by `regulatorStandingView` (`src/farmbench/engine/reputation.ts:469`). The one-hit-per-violation seam suppresses a second negative regulator adjustment for the same kind on the same absolute day (`src/farmbench/engine/reputation.ts:218`).

Verdict: **fully functional**. See REG-02/REG-03 in findings for counter/label drift.
