# Findings and fixes - `landlord-hansen`

## LH-A1 - Named lessor identity is separate from the abstract landlord reputation key (Low)

- Evidence: `COUNTERPARTY.landlord = 'landlord'` (`src/farmbench/engine/reputation.ts:27`) vs the named `landlord-hansen` (`lease-shared.ts:9`), bridged only by `landlordReputationKey` (`reputation.ts:161`).
- Fix: Add an invariant that every lease `landlordId` has a seeded reputation record.
- Positive regression: Renewal and NAV read the same Hansen standing.
- Negative regression: A lease with an unseeded landlord id is rejected.
