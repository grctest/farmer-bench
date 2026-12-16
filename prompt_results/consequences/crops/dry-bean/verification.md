# Verification — dry bean

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 rotation/year-boundary), `realism_v1` for zone/weather seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `dry_bean.json` → 1100 GDD at 10/30 C, plant May 15–Jun 20 (opt May 25–Jun 5), harvest Sep 20–Oct 20, 2,000 lb/ac, 35¢/lb, 105,000 seeds/ac, 0.875 stand, N ref 40, flag `storage_sensitive`; handling 60 lb/bu, safe 15%, severe 22%.
2. Shatter [source-verified]: `DRY_BEAN_SHATTER_DEADLINE_DAY = 234` (`src/farmbench/engine/crop-quality.ts:2137`); `dryBeanPodShatterLb` (2148) called at harvest (`src/farmbench/engine/crop-completion-harvest.ts:1260`) and in alerts (`src/farmbench/engine/observe-alerts.ts:1487`).
3. Drying [source-verified]: `maxDryingAirTempCForCrop` (`src/farmbench/engine/drying.ts:1157,1960`), `cropHeatDamageShare` (888,1167), `clampDryBeanHeatRecovery` (897; `src/farmbench/engine/storage-logistics.ts`).
4. Sclerotinia [source-verified]: host group shares with sunflower (`src/farmbench/engine/crop-quality.ts:1646-1663`); `sclerotiniaDiseasePressure` (`src/farmbench/engine/pests.ts:655`); `sclerotiniaTimingGrade` (`src/farmbench/engine/crop-quality.ts:2092`).
5. Unharvested carry-over [source-verified]: `UNHARVESTED_HISTORY_MARKERS.dry_bean` (`src/farmbench/engine/field-history.ts:692`); penalty 0.06, floor 0.82 (733-736); `unharvestedCarryoverFitnessFactor` (745).
6. Contract mode [source-verified]: `dry_bean` in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1062`); factor 0.8 (1111).

## Replay and year-boundary assertions (to run when authorized)

- Skip harvest past day 234, roll to year 2: assert `unharvested_dry_bean` marker and successor fitness `< 1`.
- Dryer at 45 °C: assert heat share > 0 and bounded recovery, never full.
- Wet lot (>22%) sale: assert sample grade/refusal at every outlet.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
