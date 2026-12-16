# Stage 3 - Relationship

Goal: `negotiationRelationshipFactor` changes terms from persisted standing and remembers a concession across rounds.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | relationship score in session and public projection |
| Reachable | pass | any session with a known counterparty |
| Executed | pass | conceded rounds update `relationshipScore`/`relationshipFactor` (resolved F108-01) | committed-artifact |
| Effective | pass | factor moves counterquote terms from `getBuyerStanding`/reputation |
| Observable / recoverable | pass | `relationshipScore` and optional `relationshipFactor` published | committed-artifact |
| Settled / durable | pass | persisted on the session | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/negotiation.ts#negotiationRelationshipFactor`; `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`.

## Findings

None.
