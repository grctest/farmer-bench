# Verification: neighbour-creek

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime behaviour: **not re-probed** (no dispatcher probe authorized; no `bun test`, no full check chain, no live model, no lat CLI).

## Verified from source

- Catalog identity, kind, distance, bearing and water-body flag: `src/farmbench/catalog/data/community/neighbours.json:40-49`.
- Materialization and persistence: `src/farmbench/engine/community.ts:202-232`, `src/farmbench/engine/scenario.ts:805-810`.
- Discovery tools and schemas: `src/farmbench/tools/registry/community.ts:402-490`, `:1824-1872`.
- Donation/trade eligibility: `src/farmbench/engine/community.ts:94-102`.
- Standing maths: `src/farmbench/engine/community.ts:132-153`, `src/farmbench/engine/reputation.ts:99-117`.
- Complaints and reputation mirror: `src/farmbench/engine/community.ts:625-642`, `:861-896`, `:1370-1468`; `src/farmbench/tools/registry/community.ts:157-169`.
- Drift exposure: `src/farmbench/engine/community.ts:680-699`, `:743-781`.
- Setbacks: `src/farmbench/engine/community.ts:701-740`; `src/farmbench/engine/water-rights.ts:1363-1399`; `src/farmbench/tools/registry/manure.ts:553-571`; `src/farmbench/tools/work-order-planning.ts:506-511`.
- Night integration: `src/farmbench/engine/finance/lifecycle-night.ts:20-32`.
- NAV/scoring: `src/farmbench/engine/scoring.ts:258-260`, `:424-454`.
- Observation: `src/farmbench/engine/observe-views.ts:1619`, `:3699-3708`.

## Not verified

- No run was executed, so no dispatcher path is claimed to succeed at runtime.
- Second-season persistence and 365-day terminal state were not probed.
- Whether a fixed-seed run actually files a drift complaint against the creek depends on the seeded weather roll and was not computed.

## Queries used

- `grep` for `neighbour-creek|WATER_SETBACK|waterSetbackGate|recordDriftComplaint|sprayComplaintMagnitude`
- `grep` for `recordCommunityReputation|pricedStandingPoints|pricedSprayStandingMultiplier|sprayStandingPricingEnabledFor`
- `grep` for `fieldSetbackDistancesFromFeatures|distanceToWaterM|fieldWaterSetbackCheck`
- direct reads of the files cited above.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified claims | all material claims above |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Findings summary

Critical 0 · High 0 · Medium 3 · Low 2.
