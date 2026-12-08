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

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified, no runtime):

- F33-01: flat `(month - 1) * 30 + day` still in `bees.ts:678-687` and `observe-views.ts:2820-2829`;
  the real calendar authority is `core/calendar.ts:105-114`, `:131-139`.
- F33-02: `lastForageCutDay` writers remain `forage.ts:548-549` and `field-work.ts:1642-1643`.
- F33-03: placement bloom test remains crop-id-only (`registry-livestock-bees-actions.ts:177-203`).
- F33-04: no-seam hives keep `bloomMultiplier = 1`, `blooming = inNectarSeason`
  (`bees.ts:1165-1191`).
- F33-05: `BLOOM_CROPS` unchanged (`apiary-quality.ts:824-831`).
- NEW-01: standing non-bloom field returns multiplier 1 with a dearth note
  (`apiary-quality.ts:886-893`), consumed at `bees.ts:1187-1198`.

Not re-verified: realized 365-day honey economics (runtime not re-probed; fixed setup would be seed
42, current ruleset, "standard diversified farm", 365 days).

Queries used: `lastForageCutDay`; `APIARY_BLOOM_CALENDAR|apiaryBloomActive|bloomBonusForField|BLOOM_CROPS|FORAGE_CUT_NECTAR_WINDOW_DAYS`;
`dayOfYearFor|monthDayTo|runDayFromJanDayOfYear|function daysInMonth`;
`export function honeyGradeFromHiveState`.

Evidence classes: 6 source-verified (5 confirmed, 1 new); committed-artifact apiary catalog;
0 runtime-probed; 0 historical.
