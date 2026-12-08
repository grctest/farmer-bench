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

## Enhancement pass

Re-verified from current source (no runtime probe, no lat CLI, no dispatcher probe):

- LL-01 **Confirmed** - `src/farmbench/engine/lease-shared.ts:11`, `catalog/data/community/landlords.json:5-8`, `src/farmbench/engine/reputation.ts:173-186`.
- LL-02 **Confirmed** - `catalog/data/negotiation/profiles.json:34-48` still has 5 rounds, 1%/1%, 35% weight, 8% spread, 14-day expiry.
- LL-03 **Corrected** (Low) - `lease_pasture` (`src/farmbench/tools/registry/leases.ts:1195-1384`) prices grazing per acre/AUM, binds `pastureFieldId` and writes `pastureAcres`/`forageKgHa`; cash settlement shares the fixed branch by design (`src/farmbench/engine/lease-engine.ts:44-48,557-562`).
- NEW-01 **New** (Medium) - `renewLeasesOnNoticeDay` passes `cashCents >= 0` and a constant-true obligations flag into `landlordStandingDelta` (`src/farmbench/engine/lease-engine.ts:1405-1429`; `src/farmbench/engine/lease-shared.ts:52-59`), so renewal standing is a solvency proxy and the `-1` branch is unreachable. Canonical entry: `landlord-hansen` NEW-01.

Could not re-verify: conservation clawback posting end to end, landlord-triggered event
mutation, invariant rejection of duplicate/vanished obligations, runtime success and second-cycle
durability (not re-probed).

Queries used in this pass: `grep` for `landlordStandingDelta|leaseRentMultiplier|landlordReputationScore`,
`adjustReputation\(|recordLandlord|landlordReputationKey`, `grazing`, `conservationRestriction`,
`crpEnrollmentEffects|landlordConsented` and `landlordStandingView|landlordStatus|get_landlord|landlordView`;
direct reads of `engine/lease-shared.ts`, `engine/lease-engine.ts` (`:495-604`, `:640-759`,
`:1100-1479`, `:1700-1779`), `engine/finance/obligations-night.ts` (`:320-503`),
`tools/registry/community.ts` (`:1615-1724`), `tools/registry/leases.ts` (`:1195-1384`),
`engine/programs.ts` (`:700-789`) and `engine/scoring.ts` (`:250-264`, `:444-458`).

Evidence-class summary for the pass: source-verified for every disposition; committed-artifact,
runtime-probed and historical none. Counts: 2 confirmed / 1 corrected / 0 invalidated / 1 new.
