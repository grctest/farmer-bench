# Verification - alfalfa

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-14-alfalfa.md` in full.
- Source anchors: `catalog/data/crops/alfalfa.json`, `engine/crop-quality.ts`
  (`alfalfaEstablishmentFactor`, `alfalfaStandAgeFactor`, `alfalfaForageQuality`),
  `engine/forage.ts` (wet-baling gate, combustion loop), `engine/forage-constants.ts`,
  `engine/crop-nutrients.ts`, `engine/market-sale-paths.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; perennial ageing and wet-baling safety are
source-live; economic viability not established.
