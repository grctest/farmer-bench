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

## Enhancement pass

Re-verified against current source (no run, no dispatcher, no lat CLI):

- `recordNeighbourComplaint` (`src/farmbench/engine/community.ts:625-642`) still writes only the neighbour row; the Night driver (`:1370-1468`), the drift chain (`:861-896`) and two more callers (`src/farmbench/engine/bees.ts:1801-1811`, `src/farmbench/engine/livestock-husbandry.ts:1732-1736`) never mirror `neighbour:<id>`. `get_reputation`'s neighbour branch masks it (`src/farmbench/tools/registry/community.ts:421-447`); the observation graph does not (`src/farmbench/engine/observe-views.ts:3699-3708`).
- `waterSetbackGate` (`src/farmbench/engine/community.ts:704-740`) still has exactly one caller, `get_drift_risk` (`src/farmbench/tools/registry/community.ts:1863`); irrigation stays at a 10 m / >20 mm check (`src/farmbench/engine/water-rights.ts:1382-1389`) and manure at 30 m (`src/farmbench/engine/manure-application.ts:560-564`, check `:666-683`).
- Spray standing pricing is still opt-in: only `--spray-standing-pricing` sets it (`src/farmbench/cli/args.ts:153`; `src/farmbench/engine/run-config.ts:274-276`, `:344-347`). `DEFAULT_RUN_CONFIG` does not exist; NC-03's fix symbol was corrected.
- Donation (`DONATION_COUNTERPARTY_KINDS`) and trade (`TRADE_COUNTERPARTY_KINDS`) still reject `water_body`; `share_equipment` still accepts any kind and grants +5 standing at lend (`src/farmbench/tools/registry/community.ts:1240-1245`), with no due-day enforcement on return (`:1322-1339`).
- The two multiplier pairs remain divergent: `communityTermsMultiplier` (0.95 at 100) vs `reputationTermsMultiplier` (1.1 at 100) (`src/farmbench/engine/community.ts:142-153`; `src/farmbench/engine/reputation.ts:109-117`).
- Catalog identity and the 0.4 km / south / `water_body: true` row: `src/farmbench/catalog/data/community/neighbours.json:40-49`. Reputation key is seeded at opening (`src/farmbench/engine/scenario.ts:806-810`).

Could not re-verify: runtime behaviour, 365-day terminal state, second-season persistence, and whether a seeded run actually files a drift complaint. Runtime not re-probed.

Queries used: grep `mirrorNeighbourStanding|recordCommunityReputation`, `neighbourReputationKey|neighbour:`, `recordNeighbourComplaint|recordComplaint(`, `waterSetbackGate`, `fieldWaterSetbackCheck`, `distanceToWaterM`, `sprayStandingPricingEnabled`, `communityTermsMultiplier|reputationTermsMultiplier`, `nearestSensitiveNeighbour`; direct reads of the cited files.

Evidence-class summary: source-verified for every claim above; committed-artifact 0, runtime-probed 0, historical 0.
