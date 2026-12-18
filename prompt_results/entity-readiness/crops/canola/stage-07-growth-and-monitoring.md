# Stage 7 — Growth and monitoring (1,100 GDD, stage gates)

**Verdict: fully functional.** Gates E/R/X/F/O/S/P pass. Evidence class:
**source-verified**.

## Public tool / action and schema

- `get_field_status` (order 1.5), `get_observation`, `get_crop_guide`
  (phase `*`), read-only; `get_grid_status` for spatial zones. No mutation in
  this stage; the stand advances through the agronomy tick.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| Stand created with valuation/GDD target | `phenology.ts#createCropStand`; `crop-completion.ts` passes `gddTarget = crop.gdd.to_maturity_c_days (1100)`, `gddBase 5`, `yieldUnit 'bu'` | source-verified |
| GDD advances at 5 °C base, 1,100 maturity | `phenology.ts#gddForDay`, `#effectiveGddForDay`, `#stageForGdd`/`#stageForStandGdd`; `crop-zones.ts#ZONE_GDD_BASE_C.canola = 5`, `#ZONE_GDD_TARGETS.canola = 1100` | source-verified |
| Live per-day stand authority | `phenology.ts#advanceCropStandTick` (live); test-only `advanceStandDayWithClimate` is not the settlement path — as documented in the prompt's implementation notes | source-verified |
| `solarGddModifier` / `photoperiodFactor` current authorities | `phenology.ts#solarGddModifier`, `#photoperiodFactor`; agronomy passes solar only for long-day (winter wheat) stands | source-verified |
| Vernalization irrelevant for spring canola | `canola.json#gdd.vernalization_included = false`; `crop-completion.ts`/`crop-zones.ts` set `vernalizationIncluded` only for winter wheat; `phenology.ts#vernalizationProgress` not applied | source-verified |
| `dailyQualityProduct` is stage-gated | `phenology.ts#dailyQualityProduct` (six category qualities, sensitivities must sum to 1), folded into `cumulativeQuality`; called from `agronomy.ts` | source-verified |
| Stages planted→emergence→vegetative→flowering→grain_fill→mature | `phenology.ts#stageForGdd` / `#stageForStandGdd` with `STAGE_GDD_FRACTIONS`; canola `pod fill` alias maps to `grain_fill` in `getCropGuide` | source-verified |
| `get_field_status` publishes population, stage, flowering, pollination, water/N stress, next tool | `observability.ts#get_field_status`: predictedFloweringDay (713), pollination factor/deficit (805–823), nitrogenStress/water Ky (914/944), enablingTool hints (931), harvest window/predicted moisture (1043–1197) | source-verified |

## Complete trace

- **Registration/availability:** reads always available; spatial grid read
  `get_grid_status` (order 1.7, observe domain, read-only, dry-run excluded).
- **Handler → engine mutation:** none in reads; the agronomy tick mutates
  stand (`advanceCropStandTick`, daily quality, GDD accrual) only while
  seedbed trafficable and the thermal gate open.
- **Scheduler/Night:** `createAgronomySystem` per-tick pass; Night grid quarter
  settlement mirrors scalar water/GDD/nutrient demand.
- **Persisted state/invariants:** `cropStand` (gddAccrued, stage, qualityHistory,
  biologicalYieldPerAcre), validated by state invariants.
- **Observation/alert:** lagging stand / approaching heat window / unmet
  pollination opportunity are published as alerts with enabling tools;
  `harvestExplainView` keeps observed numbers equal to settlement helpers.
- **Ledger/NAV:** `growingCropValueCents` scales biological yield by
  `gddAccrued/gddTarget`, applied to NAV; a failed stand values zero.
- **Repeatability:** deterministic per-tick advance; replay-safe.

No open finding unique to this stage.
