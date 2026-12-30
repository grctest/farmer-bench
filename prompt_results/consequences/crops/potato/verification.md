# Verification — potato consequence audit

## Scope and method

- **Run identity:** seed 1 (repeat 2, 3), ruleset `standard`, observability
  `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`,
  stance `pragmatist`, 365-day horizon (730-day for rotation/pathogen and
  year-boundary), `realism_v1` for zone/weather seams.
- **Method:** source-first. Current `src/` and `lat.md/` were read directly;
  `prompt_results/` was only used as a historical lead.
- **No runtime behaviour was re-probed.** No tests, lint, typecheck,
  `lat check`, full checks, live providers, or fixed-seed dispatcher probe were
  run. No operator authorization for a probe was requested, so none is
  recorded. Every evidence class in this report is `source-verified`,
  `committed-artifact`, or `historical` (prior audit), never `runtime-probed`.

## Source-derived checks (all passes unless marked gap)

1. **Identity reachability** — `CROP_IDS` (`catalog/schemas.ts`) contains
   `potato`; `catalog/crops.ts#findCropDefinition('potato')` resolves
   `catalog/data/crops/potato.json`; `SPECIALTY_CROP_IDS` includes potato;
   `seedPopulationForCrop('potato', …)` resolves.
2. **Crop-scoped machines** — `equipment.json` defines `potato_planter_4row`
   (`crop_scope:["potato"]`, `capabilities:["plant"]`, kind `planter`) and
   `potato_harvester_2row` (`crop_scope:["potato"]`, `capabilities:["harvest"]`,
   kind `specialist`). `machinery.ts#headerCoversCrop` returns true for a scoped
   machine whose scope includes the crop, false otherwise; empty scope is
   general.
3. **Timing and stand** — `timing-curves.ts#PLANTING_SLOPES.potato` (optimal
   day 105, early 0.003, late 0.008, min soil 7.2 °C),
   `#CALIBRATED_PLANTING_WINDOWS.potato` (optimal 95–115, min 7.2),
   `#FINAL_PLANTING_DAYS.potato = 140`,
   `#FINAL_PLANTING_VOID_FACTOR = 0.7`, `#CRUSTING_EMERGENCE` (loam/clay_loam,
   25–75 mm rain / 48 h), `#REPLANT_TRIGGERS.potato` (threshold 10,560, target
   17,600, deadline 125) all resolve and have callers in `plant_field` /
   `applyPlantCompletion`.
4. **Blight** — `crop-quality.ts#potatoBlightPressure` (0..1; 10–30 °C mild wet
   canopy; `priorPotatoSeasons` +0.08/season capped 0.25),
   `#potatoBlightQuality` (`clamp(1 - 0.6p, 0.4, 1)`),
   `#potatoBlightTimingAdjustment`, `#solanaceousSuccessorPressure` (0.25/season,
   cap 1 over last 4 years, `0.5x` folded at harvest),
   `#rotationPathogenPressure`, `pests.ts#cropSprayWindowAlert` (potato: −10/+14
   days, floor 0.3, enablingTool `spray_field`), and
   `pests.ts#diseaseInfectionPressure` all resolve and have live callers.
5. **Frost** — `FROST_CROP_HARDINESS_C.potato = 2`; `frostKillFraction` and
   `harvestFrostOutcome` resolve; `applyRootFrostExposure` charges 0.5 %/°C
   below 0, cap 5 %, skipped when `clampCondition === 'protected'`.
6. **Cure** — `potatoCureOutcome` produces `curingDays` (5/8/14/21 by soil
   temperature), `storability = clamp(0.93 − penalties, 0.45, 0.95)`,
   `storageLossPctPer30Days = clamp((1 − storability)·30, 1, 12)`, grade
   (`sample` if `blight ≥ 0.55` or `storability < 0.55`; US No. 1 if
   `storability ≥ 0.82 ∧ soil ≤ 20 ∧ delay ≤ 14`; else US No. 2; early caps
   ≥10 d → US No. 2, ≥20 d → sample). `harvestQualityOverlay` applies
   `valueFactor = clamp(0.75 + storability·0.25, 0.8, 1)`. Live caller:
   `crop-completion-harvest.ts#applyHarvestCompletion`.
7. **Night storage decay** — `advanceStoredCropQuality`: `idealMonthlyLoss =
   clamp((1 − storability)·30, 0.01, 0.12)`; `monthlyLoss = clamp(ideal ×
   parallelMultiplier, 0.01, 0.6)`; cumulative `storageLossPct` capped 0.95;
   `potatoCellarRotSharePct` (3 + 6/warm °C + 1/% > 95 RH, × time factor, cap
   60); clamp condition factors 1 / 1.8 / 2.4 / 3. Live caller: `agronomy.ts`
   Night.
8. **Storage entry** — `tools/registry/storage.ts#storeRootCrop` requires a root
   `storageQuality` with `storability`; `configure_root_store` validates holding
   temp/RH; `protect_clamp` charges once (`PROTECT_CLAMP_COST_CENTS`), raises
   storability ≤ 0.1 (cap 0.95), sets `clampCondition:'protected'`, refuses a
   second request.
9. **Pricing / outlet** — `GRADE_DISCOUNTS` (US No. 1 0, US No. 2 0.02, sample
   0.15, A 0, feed 0.12); `settledLotPriceCents` bruise caps (≥25 sample, ≥10
   US No. 2) and `rootStorageSettlementDock` (cap 0.6); `potatoOutletGradeDecision`
   (processor: US1 pay / US2 discount / sample refuse; food_hub & direct_csa:
   US1/US2 pay, sample discount; unknown refuse) enforced in
   `settle_specialty_contract`; `CONTRACT_SALE_STRICT_CROPS` = {potato, pumpkin};
   `CONTRACT_FALLBACK_FACTOR` 0.8; `hasOpenContractForCrop` reads
   `state.market.contracts` only. **Gaps F4, F7 confirmed.**
10. **Post-harvest** — `process_harvest_lot` (order 142) →
    `postharvestProduceGrade` sets `grade:'A'`, drops `storageQuality` for
    non-flower, ignores `lot.grade`; `GRADE_DISCOUNTS['A'] = 0`. **Gap F2
    confirmed.**
11. **Ledger / NAV** — `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`,
    `scoreFarmRun`, `assertStateInvariants` resolve; `disposeRefusedLot` is
    once-keyed; `consumeInventoryQuantity` removes the lot on sale.
12. **Observation** — `buildObservation` (`observe.ts` line 5509),
    `observe-views.ts#buildObservationContext`, `get_field_status`
    (`frostRisk`, `frostEscapeMarginDays`, `cureForecast` via
    `potatoFieldCureForecast`), `cropSprayWindowAlert`, `crop:handling_risk`,
    `crop:plow_obligation`, `rootHoldingAlerts`, `clamp-overrun`,
    `contractFallback`. **Gaps F8, F9, F10 confirmed.**

## Year-boundary assertions (source-derived, not runtime-probed)

- At `day === 365 && phase === 'night'`, `crop-completion.ts#advanceFieldCrop`
  calls `writeCarryOverFieldMarker(field, stand.cropId, yearIndex)`.
  `UNHARVESTED_HISTORY_MARKERS` does **not** contain `potato`, so an
  unharvested potato writes no marker via that path. → **F1 open**.
- The annual `cropStand` is retained across the rollover (no clearing branch
  outside perennial/flower cases), so the field cannot be silently reused.
- A harvested potato inherits a persisted `fieldHistory` row and
  `plowRequiredNext`; persisted `storageQuality` carries `storedYearIndex` /
  `storedDay` so decay continues into the next year via `currentOrdinal`.
- No silent reset of failed stands, rotation pressure, cure/cellar state, sample
  lots, plow obligation or receivables was found in source; the only structural
  gap is the unharvested marker (F1).

## Replay / duplicate-completion assertions (source-derived)

- `applyHarvestCompletion` clears the stand on completion, so a replay cannot
  re-credit the same harvest.
- `settledLotPriceCents` consumes inventory via `consumeInventoryQuantity`; a
  refusal path returns before any ledger write.
- `disposeRefusedLot` is once-keyed; a repeated disposal cannot double-charge.
- No duplicate-completion hook that re-enters `applyHarvestCompletion` was
  found. These assertions are source-derived only and were not exercised at
  runtime.

## Explicit non-re-probed statements

- No dispatcher calls, fixed-seed runs, tests, lint, typecheck, `lat check`,
  full checks, providers, or live probes were executed for this audit.
- Quantitative outcomes (cash, NAV, yield, grade percentages) were not observed;
  all numeric statements are derived from source constants and catalog data.
- Only `src/farmbench/engine/scheduler/index.ts` changed after the prior audit;
  it does not touch potato, so the prior findings remain open as recorded in
  `findings-and-fixes.md`.
