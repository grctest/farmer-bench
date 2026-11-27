# Landlord standing

**Verdict: GUARDED (named, persistent, idempotent).** The underpayment is charged to the named lessor key, not to an abstract `landlord` bucket.

## Design intent

[[lat.md/community-welfare.md#Counterparty reputation]]: "The named lessor is bound at opening: `buildStartingState` stamps `landlordId` from `NAMED_LANDLORD_ID`, `landlordReputationKey` resolves that key even for NAV's lease-less call..." ([[src/farmbench/engine/reputation.ts#landlordReputationKey]]).

## Source trace (source-verified)

- `src/farmbench/engine/reputation.ts:167` `landlordReputationKey(state, leaseId?)`: with no lease id returns `agreements[0]?.landlordId ?? COUNTERPARTY.landlord`; with a lease id returns that agreement's `landlordId ?? COUNTERPARTY.landlord`. Comment at `:163-165` requires agreement and `catalog/data/community/landlords.json` to agree.
- `src/farmbench/engine/finance/obligations-night.ts:282` `leaseRentNight` pays on the two `LEASE_INSTALLMENT_DAYS`; `:310-317` docks the resolved landlord once per lease on a late installment via `adjustReputation(next, standingKey, ...)` with an application key for night idempotency.
- `src/farmbench/engine/lease-engine.ts:1221-1230` crop-share settlement also resolves `landlordReputationKey(next, agreement.leaseId)`, computes `landlordStandingDelta(...)` and calls `adjustReputation(next, standingKey, delta, 'lease standing')`.
- `src/farmbench/engine/lease-engine.ts:1474,1499` renegotiation likewise resolves and adjusts the named key.
- `src/farmbench/engine/reputation.ts:152` `getReputationScore` reads the persisted score; bounds are `REPUTATION_MIN_SCORE`/`MAX_SCORE` (documented in [[lat.md/community-welfare.md#Counterparty reputation]]).

## Observed state changes / rejection codes (source-derived)

- Underpayment is not a silent free land use: a late rent installment produces a standing debit on the named landlord, deduplicated by application key so repeated Night passes cannot double-charge.
- Standing is persisted in `state.reputation` and survives replay (the [[lat.md/community-welfare.md]] persistence claim); the response is a state mutation, not a tool rejection code.
- Score effect: reputation feeds sale price/terms multipliers (`reputationPriceMultiplier`, `reputationTermsMultiplier`) and buyer-standing resolution, so a damaged landlord relationship can price future transactions; NAV itself sees the cash/rent posting rather than a reputation credit.

## Assessment

The landlord-standing path is sound. Residual issue: `landlordReputationKey` falls back to the abstract `COUNTERPARTY.landlord` both when there is no agreement (NAV's lease-less call, by design) and when an agreement exists but has no `landlordId`. A lease created without a named lessor therefore silently charges the generic bucket, which weakens the "named standing" contract. Low severity.
