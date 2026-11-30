# Stage 1 — Identity and catalog

## Claim under audit

Is `landlord-hansen` a real catalogued lessor (40 acres named lessor behind `LeaseAgreement.landlordId`) with a persisted reputation key?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `catalog/data/community/landlords.json:4-8` | source-verified | `id:'landlord-hansen'`, `acres:40` |
| `engine/lease-shared.ts#NAMED_LANDLORD_ID:11` | source-verified | `'landlord-hansen'` |
| `engine/scenario.ts#buildStartingState` | source-verified | stamps `landlordId` into opening lease |
| `reputation.ts#landlordReputationKey` (grep: lease-engine.ts:1230, community.ts:1468, scoring.ts:426) | source-verified | resolves named key |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | lease/status tools | catalog + lease state | read / lease actions | n/a | `leases.agreements[]` | lease id in notices | NAV uses named key | `lease-shared.ts#NAMED_LANDLORD_ID`, `scoring.ts:426` | source-verified |
| Reachable | `renegotiate_lease {leaseId}` | named lease id | standing delta | n/a | reputation key | band | rent terms | `community.ts:1468` | source-verified |

## Verdict

**Fully functional** for identity, catalog and lease binding. Runtime not re-probed.

## Regression scenarios

Positive: opening lease shows `landlordId='landlord-hansen'` with 40 acres. Negative: an unknown lease id returns a specific rejection with no state change.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
