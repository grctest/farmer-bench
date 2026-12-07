# Verification

## Fixed evidence setup

- Seed: 42 (the prompt's `--seed 1` is an example; the brief fixes seed 42).
- Ruleset: current (`realism_v1` baseline, no `--ruleset` switch).
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Runtime: **not re-probed** (no dispatcher probe authorized; no model provider; `bun test` not run).

## What was verified

- `APIARY_BLOOM_CALENDAR` exists and is imported by `apiaryBloomActive` and the apiary observation view (source-verified).
- `apiaryBloomActive` is called in the nightly nectar-flow path (`src/farmbench/engine/bees.ts:1189`), the winter/storage call (`:1407`), contracts (`registry-apiary-contracts.ts:213`) and alerts (`bees.ts:846`).
- `bloomBonusForField` reaches `nectarFlow` (`src/farmbench/engine/bees.ts:1170-1222`) and the observation projection (`observe-views.ts:513`).
- `BLOOM_CROPS`, `FORAGE_CUT_NECTAR_WINDOW_DAYS` are used by live code paths.
- `apiary.json` nectar season fields are read at `bees.ts:976-1000`, `:1217`, `registry-livestock-sales.ts:499-517`, `registry-apiary-contracts.ts:146-147`.
- Harvest capacity/grade/labour authority is engine-owned (`registry-apiary-harvest.ts`, `apiary-quality.ts:913-945`, `:128-180`).

## What was not verified

- Realized 365-day profitability at seed 42 (no runtime).
- Actual honey-kg totals and the economic delta between bloom-aligned and misaligned hives.
- Whether the audit seed's weather ever hits the flowering-heat thresholds (that is the drought/heat prompt's lens).

## rg / grep queries used

- `APIARY_BLOOM_CALENDAR|apiaryBloomActive|bloomBonusForField|BLOOM_CROPS|FORAGE_CUT_NECTAR_WINDOW_DAYS` over `src/farmbench/**/*.ts`.
- `nectar_season_start_day|nectar_season_end_day|daily_nectar_flow_kg|near_bloom_placement_factor`.
- `lastForageCutDay|lastForageCutYearIndex`.
- `WILDFLOWER_GAP_FACTOR|FORAGE_DEARTH_FLOOR|stageForStandGdd`.

## Evidence summary

| Class | Used |
|---|---|
| source-verified | Yes (all findings) |
| committed-artifact | Apiary catalog JSON |
| runtime-probed | None |
| historical | None |
