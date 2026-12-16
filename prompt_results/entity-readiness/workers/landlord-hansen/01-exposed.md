# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Identity | `NAMED_LANDLORD_ID = 'landlord-hansen'` (`src/farmbench/engine/lease-shared.ts:9`) | source-verified |
| Bound at opening | `landlordId` stamped on the opening 40-acre lease (`src/farmbench/engine/scenario.ts:573`) | source-verified |
| Reputation key | `landlordReputationKey` (`src/farmbench/engine/reputation.ts:161`) | source-verified |

## Trace

- Tool: lease tools
- Persisted: `LeaseAgreement.landlordId`
- Symbols: `NAMED_LANDLORD_ID`
- Class: source-verified

## Assessment

Pass.
