# Stage 1: Identity and catalog

**Verdict: PASS.** `landlord-hansen` is a catalog row with 40 acres, a published named id, a lease binding and a pre-seeded reputation entry.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Catalog record exists | PASS | `src/farmbench/catalog/data/community/landlords.json:5-8` (`id: landlord-hansen`, `acres: 40`) | source-verified |
| Stable named id | PASS | `NAMED_LANDLORD_ID = 'landlord-hansen'` (`src/farmbench/engine/lease-shared.ts:11`) | source-verified |
| Lease binds the named lessor | PASS | `landlordId: NAMED_LANDLORD_ID` on the opening lease (`src/farmbench/engine/scenario.ts:571-577`) | source-verified |
| Reputation key persisted | PASS | `createReputationState([...COUNTERPARTY, NAMED_LANDLORD_ID, ...])` (`src/farmbench/engine/scenario.ts:806-810`) | source-verified |
| Not a display name | PASS | key resolves through `landlordReputationKey` (`src/farmbench/engine/reputation.ts:173-186`) | source-verified |
| Counterparty classification | PASS | `counterpartyKind(NAMED_LANDLORD_ID) → 'landlord'` (`src/farmbench/engine/negotiation.ts:51-56`) | source-verified |

## Trace

- Public tools: `get_reputation` (`counterpartyId: landlord-hansen`), `get_lease_status`, lease tools.
- Registration: `communityToolEntries` and `leasesToolEntries`.
- Handler: `landlordReputationKey` (`src/farmbench/engine/reputation.ts:173-186`); `getCounterpartyReputation` also maps the abstract `landlord` key to it (`:148-155`).
- Engine mutation: none on read.
- Persisted state: `state.leases.agreements[].landlordId`, `state.reputation.counterparties['landlord-hansen']`.
- Observation: `reputation` list (`src/farmbench/engine/observe-views.ts:3699-3708`).
- Ledger / NAV: `src/farmbench/engine/scoring.ts:449-454`.
