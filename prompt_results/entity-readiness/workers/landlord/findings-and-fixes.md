# Findings and fixes - abstract `landlord` and named `landlord-hansen`

## LL-A1 - Two landlord identities (abstract key and named lessor) rely on a resolver to stay consistent (Low)

- Evidence: `COUNTERPARTY.landlord = 'landlord'` (`src/farmbench/engine/reputation.ts:27`) while the opening lease binds `landlord-hansen` (`src/farmbench/engine/lease-shared.ts:9`); `landlordReputationKey` bridges them.
- Fix: Document the resolver as the single authority and add an invariant that a lease's `landlordId` always has a seeded reputation entry.
- Positive regression: A lease against landlord-hansen reads the same standing in NAV and negotiation.
- Negative regression: A lease with an unknown landlord id is rejected.
