# Verification - winter wheat

Runtime behavior is **not re-probed**. No dispatcher probe, test, lint,
typecheck, `lat check`, full check chain or live provider was run. All checks
are source-derived or committed-artifact.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Catalog identity | `catalog/data/crops/winter_wheat.json` | GDD 0/25/1650 with vernalization; plant Aug 25-Oct 5, opt Sep 1-20; harvest Jul 5-20 year_offset 1; 80 bu/ac; 600 c/bu; 1.35M seeds/ac; 0.85 stand; N ref 90; stubble/storage/straw flags |
| Vernalization requirement | `phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | 600 hours |
| Chill accrual | `chill-photoperiod.ts#nightChillHoursForSoilTemp` | 24 h below 7 C soil, else 3.6 h |
| Stage hold | `phenology.ts#stageForStandGdd` :588-610 | flowering/grain_fill/mature returned as `vegetative` until satisfied |
| GDD scaling | `phenology.ts#effectiveGddForDay` :1064-1105 | thermal GDD × vernalization progress × photoperiod × solar |
| Persistence across Day 365 | `clock.ts#advancePhase`; field state | No code clears `cropStand.vernalizationHours` or stage at rollover |
| Harvest horizon | `run-config.ts#HARVEST_HORIZON_REQUIREMENTS` | winter_wheat 730; runner default 365 (`lifecycle-drivers.ts` :800) |
| Horizon disclosure | `registry-work-order-planting.ts` :1666-1701; `observability.ts` :1088-1098 | `requiresMultiYear` + `HARVEST_OUTSIDE_HORIZON` with `season --days 730` |
| Harvest window gate | `registry-work-order-harvest.ts` :324-360 | Enforced for year_offset >= 1; after year-2 window it is permanently outside |
| Winterkill | `crop-kill-gates.ts#hardinessThresholdC` | winter wheat -5 C, hardened frost slope 12 C |
| DON channel | `crop-completion-harvest.ts` :971-978 | Only barley stamps `donRiskPct` on the whole-field path (WW-H1) |
| Sprout damage | `harvest.ts#sproutDamagePctForHarvest` | Winter wheat only; bounded 0-100 |
| Straw byproduct | `crop-completion-harvest.ts` :344-355 | Deterministic `L-<order>-STRAW` lot, once-only income stamp |
| Storage sensitivity | `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS` | winter_wheat present; Night multiplier 1.25 |
| Elevator shrink | `grain-handling.json`; `elevator.ts#elevatorScaleShrink` | Null band -> zero shrink, drying fee still charged (WW-L1) |

## Year-365 and 730-day assertions (source-derived, not executed)

- Snapshot diff before/after Day 365: stand stage, chill hours, work orders,
  inventory and ledger are all field/state values with no rollover reset; the
  only Day-365 Night special cases are perennial-block expiry and flower cut
  cycles (`crop-completion.ts` :1814-1838), neither of which matches wheat.
- A mature stand at Day 365 remains on the field and can be harvested only in
  the year-2 Jul 5-20 window; a failed stand stays failed.
- A warm-autumn control: chill advances at the 15% warm-night share, so the
  flowering gate holds for a long time but cannot be permanently stuck.
- Grain and straw lots can each settle once; no phantom lot is minted from a
  failed stand because harvest requires `stage === 'mature'`.
- Snapshot reload was not executed; `assertStateInvariants` runs on persisted
  reads per `lat.md/invariants.md`, which is the source-level guarantee.

## Authorized probe evidence

None. No operator authorization was given for a fixed-seed dispatcher probe.

## Explicit non-re-probed statements

- Multi-year dispatcher success (plant -> overwinter -> harvest) is not
  re-probed.
- Winterkill, vernalization trajectories and Day-365 state diffs are
  source-derived, not executed.
- `realism_v1` winter-survival and zoned settlement behavior were read, not
  run.
