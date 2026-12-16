# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Named lessor bound at opening | `NAMED_LANDLORD_ID = 'landlord-hansen'` (`src/farmbench/engine/lease-shared.ts:9`), stamped as `landlordId` (`src/farmbench/engine/scenario.ts:573`) | source-verified |
| Reputation key resolves | `landlordReputationKey` (`src/farmbench/engine/reputation.ts:161`) used even for lease-less NAV (`:142`) | source-verified |
| Negotiation classifies it | `counterpartyKind` returns landlord, not unknown (`src/farmbench/engine/negotiation.ts`) | source-verified (prompt note + source) |

## Trace

- Tool: lease tools, `negotiate`
- Registry: leases/advanced-systems
- Persisted: `LeaseAgreement.landlordId`
- Observation: lease status in observation
- Symbols: `NAMED_LANDLORD_ID`, `landlordReputationKey`
- Class: source-verified

## Assessment

Pass: the named lessor has a real identity and NAV effect.
