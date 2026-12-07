# Verification: neighbour-town

## Fixed evidence setup

- Seed: 42; ruleset: current; opening scenario: "standard diversified farm"; horizon: 365 days.
- Runtime behaviour: **not re-probed** (no dispatcher probe, no `bun test`, no full check chain, no live model, no lat CLI).

## Verified from source

- Catalog identity and 2.5 km south geometry: `src/farmbench/catalog/data/community/neighbours.json:50-60`.
- Donation eligibility and town distance: `src/farmbench/engine/community.ts:94-97`, `:104`, `:113-119`; `src/farmbench/tools/registry/community.ts:262-326`.
- Donation handler and accounting: `src/farmbench/tools/registry/community.ts:1343-1563`, `:335-384`.
- Standing and multipliers: `src/farmbench/engine/community.ts:132-153`.
- Night complaint and reset: `src/farmbench/engine/community.ts:625-642`, `:1370-1468`, `:341-357`; `src/farmbench/engine/finance/lifecycle-night.ts:20-32`.
- Drift exposure and distance constants: `src/farmbench/engine/community.ts:652-661`, `:680-699`, `:743-781`.
- NAV neutralization: `src/farmbench/engine/scoring.ts:432-446`.
- Observation: `src/farmbench/engine/observe-views.ts:1619`, `:3699-3708`.

## Not verified

- No run executed; no dispatcher success claimed.
- Second-season persistence and 365-day terminal state not probed.
- Whether a seeded run actually files a noise or trespass complaint against Milltown was not computed.

## Queries used

- `grep` for `neighbour-town|DONATION_COUNTERPARTY_KINDS|TOWN_DONATION_MAX_DISTANCE_KM|counterpartyKindForNeighbour|resetFoodBankIntake`
- `grep` for `recordCommunityReputation|mirrorNeighbourStanding|recordNeighbourComplaint`
- `grep` for `DRIFT_KIND_MAX_DISTANCE_KM|neighbourIsDriftExposed`
- direct reads of the files cited.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Findings summary

Critical 0 · High 0 · Medium 2 · Low 2.
