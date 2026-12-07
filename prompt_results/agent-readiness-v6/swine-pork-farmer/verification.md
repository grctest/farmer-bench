# Verification

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No dispatcher probe authorized; `bun test`, the check chain, a model provider and the lat CLI were not run.

## Verified (source-verified)

- Swine is a first-class species: `src/farmbench/engine/livestock.ts:53`, catalog `catalog/data/animals/animals.json:96`, head limit `livestock-constants.ts:62`.
- Four-component ration: `livestock-ration.ts:85-89`; fodder-roots buyable `catalog/data/products/feed.json:46`.
- Growth curve 140 kg / ~120 days: `livestock-growth.ts:75-86`; cohort constants `livestock-health.ts:282-301`.
- Breeding window (sow 114 days): `livestock-breeding.ts:42-46`; disease advancement `livestock-disease.ts:188`; routine procedures `routine-husbandry.ts:213`; weigh sessions `herd-work.ts:318`.
- Sale gate funnel: `livestock-sale-gate.ts`, `registry-livestock-sales.ts`.
- Carcass grading from persisted state: `livestock-processing.ts:357-390`.
- `feedForGainKg` has no live caller: `calibrated-livestock.ts:154`, `livestock.ts:6`.

## Not verified

- That a fixed-seed 365-day dispatcher run can acquire, grow, process and sell swine (runtime).
- Profitability / feed-conversion economics (runtime).
- Exact catalog purchase prices and cash feasibility (no runtime).

## Queries used

- `grep "swine" src/farmbench/engine/livestock-ration.ts`
- `grep "swine" src/farmbench/engine/livestock-growth.ts`
- `grep "feedForGainKg" src/farmbench`
- `grep "COHORT_MARKET_WEIGHT_KG" src/farmbench/engine`
- `grep "buy_livestock|manage_livestock|send_to_processing|sell_product" src/farmbench/tools/registry`

## Evidence summary

Technical support: source-complete across all seven stages. Economic result: not established.
