# Verification

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No dispatcher probe authorized; `bun test`, the check chain, a model provider and the lat CLI were not run.

## Verified (source-verified)

- Swine is a first-class species: `src/farmbench/engine/livestock.ts:53`, catalog `src/farmbench/catalog/data/animals/animals.json:96`, head limit `livestock-constants.ts:62`.
- Four-component ration: `livestock-ration.ts:85-89`; fodder-roots buyable `src/farmbench/catalog/data/products/feed.json:37`.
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

## Enhancement pass

Re-verification against current source (no runtime; no bash commands were run in this pass beyond reads/greps):

- `feedForGainKg` - confirmed dead at `src/farmbench/engine/calibrated-livestock.ts:154`; the only other hit is the barrel re-export `src/farmbench/engine/livestock.ts:6`. The live FCR path is `calibratedFeedConversionRatio` (`livestock-tick.ts:1507`, `livestock-health.ts:392`), and `feedConversionAtWeight` (`livestock-growth.ts:194-205`) is a third authority. F13-01 fix re-targeted.
- `COHORT_MARKET_WEIGHT_KG` - confirmed at `livestock-health.ts:285` (swine 140) against `SPECIES_GROWTH_CURVES.swine.marketWeightKg` (`livestock-growth.ts:79`). Scope extended: `COHORT_DAILY_GAIN_KG.swine` (`:277`) and `COHORT_DAYS_TO_MARKET.swine` (`:300`) duplicate the growth curve too; `beef_cow_calf` at `:286` already derives from the curve. F13-02 corrected.
- Stale reference corrected: the catalog moved from repository-root `catalog/` to `src/farmbench/catalog/`. `catalog/data/animals/animals.json:96` -> `src/farmbench/catalog/data/animals/animals.json:96`; `catalog/data/products/feed.json:46` -> `src/farmbench/catalog/data/products/feed.json:37` (fodder-roots is at line 37).
- Registry ownership corrected: `get_herd_status` is a `PLACEHOLDER_TOOLS` read in `foundation.ts:136`, `get_processor_queue` is in `markets.ts:1938`, and `manage_markets` is registered by `marketRhythmToolEntries` (`market-rhythm.ts:46-50`), not by `w3-read-tools.ts`.
- Re-checked symbols that still match: `BREEDING_WINDOWS` (`livestock-breeding.ts:42`, sow 114 at `:46`), `advanceHerdDisease` (`livestock-disease.ts:188`), `applyRoutineProcedure` (`routine-husbandry.ts:213`), `runWeighSession` (`herd-work.ts:318`), `livestockSaleGate` (`livestock-sale-gate.ts:405`), `checkLivestockSaleAllowed` (`livestock-health.ts:200`), `issueMovementCertificate` (`livestock-movements.ts:253`), `swineCarcassGrade` (`livestock-processing.ts:357`), `buyLivestock` (`registry-livestock-sales.ts:1677`), `sellLivestockProduct` (`:401`), `speciesForLivestockProduct` (`:118`), `marketsToolEntries` (`markets.ts:256`).

Evidence classes in this pass: source-verified only. Committed-artifact and historical claims were not re-used; runtime-probed remains absent.

## Evidence summary

Technical support: source-complete across all seven stages. Economic result: not established.
