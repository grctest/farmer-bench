# Verification: landlord-hansen

## Fixed evidence setup

- Seed: 42; ruleset: current; opening scenario: "standard diversified farm"; horizon: 365 days.
- Runtime behaviour: **not re-probed** (no dispatcher probe, no `bun test`, no full check chain, no live model, no lat CLI).

## Verified from source

- Lessor catalog row: `src/farmbench/catalog/data/community/landlords.json:5-8`.
- Named id and opening binding: `src/farmbench/engine/lease-shared.ts:11`; `src/farmbench/engine/scenario.ts:571-577`, `:806-810`.
- Key resolution: `src/farmbench/engine/reputation.ts:148-186`.
- Renegotiation: `src/farmbench/tools/registry/community.ts:1623-1707`; `src/farmbench/engine/lease-engine.ts:1722-1770`; `src/farmbench/tools/registry/land-auctions.ts:650-665`.
- Renewal and notice: `src/farmbench/engine/lease-engine.ts:696-715`, `:1391-1444`; `src/farmbench/engine/lease-shared.ts:19-30`; `src/farmbench/engine/observe-alerts.ts:681-699`.
- Late rent: `src/farmbench/engine/finance/obligations-night.ts:363-382`.
- NAV: `src/farmbench/engine/scoring.ts:258-260`, `:449-454`.
- Counterparty classification: `src/farmbench/engine/negotiation.ts:51-56`.

## Not verified

- No run executed; no dispatcher success claimed.
- Second-season persistence and 365-day terminal state not probed.
- The exact day-185 renewal outcome for seed 42 was not computed.

## Queries used

- `grep` for `NAMED_LANDLORD_ID|landlordReputationKey|landlordStandingDelta|leaseRenewalTerms|lease_notice`
- `grep` for `landlord-hansen|get_landlord|landlordStatus`
- direct reads of the files cited.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Findings summary

Critical 0 · High 0 · Medium 1 · Low 3.

## Enhancement pass

Re-verified from current source (no runtime probe, no lat CLI, no dispatcher probe):

- LH-01 **Confirmed** (Medium) - `community.ts:1663-1669` threshold 65; `scenario.ts:806-810` opening 50; `lease-engine.ts:1391-1444,1752-1754` positive writers; `obligations-night.ts:363-382` late dock. One season reaches at most 52.
- LH-02 **Confirmed** (Low) - `reputation.ts:173-186` (`agreements[0]?.landlordId`), consumed by `scoring.ts:449-454`.
- LH-03 **Confirmed** (Low) - no landlord-specific view; generic list `observe-views.ts:3699-3708`, lease alerts `observe-alerts.ts:681-699`, regulator analogue `reputation.ts:461-480`.
- LH-04 **Corrected** (Low) - three direct writers (`lease-engine.ts:1429,1753`; `obligations-night.ts:368-376`); `land-auctions.ts:650-665` and `advanced-systems.ts:400-410` are readers.
- NEW-01 **New** (Medium) - `lease-engine.ts:1405-1429` passes `cashCents >= 0` and a constant-true obligations flag into `landlordStandingDelta` (`lease-shared.ts:52-59`); the `-1` branch is unreachable at renewal.
- NEW-02 **New** (Low) - `leases.ts:1989-1990,2064-2094` infers lessor consent from an active lease, reports `crpEnrollmentEffects` (incl. a `-1` branch defined at `programs.ts:753-758`) as data only, and never writes standing.

Could not re-verify: exact day-185 outcome for seed 42, second-season persistence, 365-day
terminal state, runtime success (not re-probed).

Queries used in this pass: `grep` for `landlord-hansen|NAMED_LANDLORD|landlordReputationKey|landlordStandingDelta|leaseRenewalTerms`,
`adjustReputation|recordLandlord|landlordReputationKey`, `landlordStandingView|landlordStatus|get_landlord|landlordView`,
`conservationRestriction`, `crpEnrollmentEffects|landlordConsented`; direct reads of
`engine/reputation.ts` (`:20-199`, `:330-509`), `engine/lease-engine.ts` (`:640-759`,
`:1100-1479`, `:1700-1779`), `engine/finance/obligations-night.ts` (`:320-503`),
`tools/registry/community.ts` (`:1615-1724`), `tools/registry/leases.ts` (`:1195-1384`,
`:1961-2144`), `engine/programs.ts` (`:700-789`), `engine/scoring.ts` (`:250-264`, `:444-458`),
`engine/observe-views.ts` (`:3690-3719`, `:4120-4121`) and `engine/observe.ts` (`:3390-3449`).

Evidence-class summary for the pass: source-verified for every disposition; committed-artifact,
runtime-probed and historical none. Counts: 3 confirmed / 1 corrected / 0 invalidated / 2 new.
