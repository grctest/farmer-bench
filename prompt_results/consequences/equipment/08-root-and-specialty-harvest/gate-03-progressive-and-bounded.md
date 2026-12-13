# Gate 3 - Progressive and bounded

Holding, frost, cure, blight, flower decay, wear and debt worsen under explicit
clamps and integer settlement.

## Bounded curves (source-verified)

- **Potato cure/storability:** `potatoCureOutcome`
  (`crop-quality.ts:136-200`) returns storability clamped 0.45-0.95 and
  1-12% loss per 30 days; heat, delay, early-lift, blight and low quality each
  subtract a bounded share. Grade ladder US No. 1 / US No. 2 / sample, with a
  10-day and 20-day early-lift cap.
- **Cellar rot:** `potatoCellarRotSharePct` clamps 0-60%
  (`crop-quality.ts:1189-1216`); `rootCellarConditionMultiplier` clamps 1-3
  (`:1146-1186`); monthly loss is clamped 0.01-0.6 and cumulative loss 0.95
  (`advanceStoredCropQuality`, `:1218+`).
- **Clamp conditions:** `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`
  protected/warm/wet/frozen = 1/1.8/2.4/3 (`:266-273`).
- **Sugar beet:** sucrose decays 0.015%/day and tare rises 0.01%/day times the
  clamp multiplier over at most 90 days, bounded by `SUGAR_BEET_QUALITY_BANDS`
  (`:253-259`, `:1527-1567`). Value ratio is clamped 0.6-1.
- **Frost:** `rootFrostExposureLossPct` = 0.5% per sub-zero degree, capped 5%
  per night, cumulative `storageLossPct` capped 0.95 (`:471-534`).
- **Flowers:** `advanceFlowerQuality` monotonically reduces remaining vase life
  and raises damage, forcing `cull` at zero vase life or 75% damage
  (`flower-quality.ts:153-212`); Night decay defaults to 12 C/70% RH and
  penalizes warm/dry holding.
- **Wear/debt:** shared `applyMachineWear`, breakdown hazard, repair downtime and
  deferred upkeep accrual are bounded by their own clamps
  (`machinery.ts`, `upkeep.ts`; `finance-upkeep.ts#applyUpkeepDeferredAccrual`).

## Gaps

- The clamp hold window (`clampHoldDays`, 10-30) is validated and displayed but
  never read by decay or frost, so a clamp held past its declared window has no
  progressive penalty (F2).
- `clampCondition` is a caller label, not derived from the persisted cellar
  temperature/RH, so the progressive multiplier can be freely chosen (F1).
- `curingDays` is persisted but no cure clock delays storage or sale, so the
  cure stage has no progression (F9).

## Verdict

Bounded and monotone for the curves that are wired; the multiplier selection and
the hold/cure clocks are caller- or display-only.
