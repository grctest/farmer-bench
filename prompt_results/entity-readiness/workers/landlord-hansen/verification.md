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
