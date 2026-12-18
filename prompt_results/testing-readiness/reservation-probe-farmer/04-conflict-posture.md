# Conflict posture

Design: `lat.md/information-programs.md#Professional consultations` - counterparty
standing and declared conflicts stay visible without publishing truth.

## Source evidence

- `counterpartyKind` (`src/farmbench/engine/negotiation.ts:32-67`) classifies from
  canonical ids only: co-op buyer, NPC farm, buyer, supplier, landlord, labour, unknown.
  It never trusts a caller kind; an unknown id stays `unknown` rather than gaining buyer
  terms.
- `createNegotiationSession` (`negotiation.ts:406-409`) sets the session counterparty
  kind from the profile, or `landlord` for a lease subject.
- `open_negotiation` resolves standing from `buyer_standing` or
  `landlord_reputation` and returns `standingSource`, `relationshipScore` and
  `resolvedReputationKey` (`advanced-systems.ts:453-463, 504-514`).
- Advice sources publish `conflictOfInterest` (`info-network.ts:466`); negotiation
  sessions publish `counterpartyKind` but no reservation.

## Observed behaviour

The probe session showed `counterpartyKind: "buyer"`, `counterpartyId:
"elevator-staff"`, `relationshipScore: 50`, `relationshipFactor: 1` and no hidden
field. Relationship score moves with rounds (RP-2) but the kind is derived.

## Result

PASS. No caller-supplied kind or standing is trusted, and nothing hidden is disclosed.
