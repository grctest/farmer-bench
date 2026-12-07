# Landlord verification

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- No dispatcher probe was run; runtime behaviour is **not re-probed**.

## What was verified (source-verified)
- `COUNTERPARTY.landlord = 'landlord'` (`reputation.ts:29`).
- Named lessor exists: `NAMED_LANDLORD_ID='landlord-hansen'` (`lease-shared.ts:11`) and
  `landlords.json:5`.
- `landlordReputationScore`/`landlordReputationKey` resolution (`reputation.ts:149,173`).
- `neg-landlord-standard` profile with 5 rounds, 1%/1% concession, 35% relationship weight, 8%
  reservation spread, 14-day expiry (`profiles.json:35-48`).
- `leaseRentMultiplier`, renewal refusal below score 15 (`lease-engine.ts:686-709`).
- Rent settlement via `postLedgerEntry`, fixed/flex/crop-share branches, reservation-release
  notices (`lease-engine.ts:1164-1361`).
- Notice day 185 and missed-notice recurrence (`lease-shared.ts:14-30`).

## What could not be verified
- Grazing/pasture lease as a distinct form affecting land state.
- Conservation-restriction clawback ledger posting.
- Landlord-triggered events mutating persisted state.
- `assertStateInvariants` rejecting duplicate leases or vanished rent obligations.
- Runtime success, economic viability, second-cycle durability.

## Queries used (rg patterns via the grep tool)
- `COUNTERPARTY|neg-landlord-standard|landlord|counterpartyKind|negotiationToolEntries`
- `neg-landlord|landlord-standard|"landlord"` across catalog JSON
- `landlord|rounds|concession|reservation|relationshipWeight|expiry` in `negotiation.ts`
- `negotiationProfiles|NegotiationProfile|neg-|concessionSchedule|reservationSpread`

## Evidence-class summary
- source-verified: LL-01, LL-02, and the stage matrices above.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: none relied upon.
