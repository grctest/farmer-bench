# The warm-winter-vernalization-failure farmer — audit report

Static + fixed-seed runtime audit for
`prompts/environmental-prompts/60-warm-winter-vernalization-failure-farmer.md`.
Re-derived from the current tree on 2026-12-29. Runtime evidence uses
`--seed 1` through the public dispatcher (`createRun` → `createSession` →
`invokeTool`) and the pure engine helpers; no live model provider was called.

## Verdict

**Implemented — the chilling mechanic, readouts, recovery path, horizon guard,
grade dock and counterfactual lens are all live and verified on the current
tree.** The zoned run now publishes per-zone chill progress/satisfaction/
stage hold, a chilling-short stand can be abandoned, a bounded 365-day run
refuses the unreachable year-offset winter-wheat booking (and names
`season --days 730`), the crop guide publishes the 600 h / 7 °C / warm-night
parameters before planting, late-planting fitness reaches harvest grade, and a
`warm-winter-vernalization-farmer` counterfactual lens prices the shortfall.

Live and consequential (`runtime-probed`, seed 1):

- **Chilling accrual** — Night chill credit is weather-derived, crop-specific and
  cold-band only (`CHILLING_SOIL_TEMP_C = 7`, `WARM_NIGHT_CHILL_SHARE = 0.05`).
  The warm-night share was tightened so warm nights no longer carry a mild
  winter over the requirement.
- **Development gate** — `stageForStandGdd` holds a thin-chilled stand at
  `vegetative` even at 96 % of GDD; `effectiveGddForDay` scales thermal GDD by
  the progress fraction; harvest requires `mature`.
- **Planting-window haircut** — `calibratedPlantingYieldFactor` flows through
  `plantingFitness` into `yieldPotentialPerAcre` and now also caps harvest
  grade through `plantingWindowGradeCap`.
- **Replant / switch** — a failed stand can be replanted; a chilling-short
  vernalizing stand can now be terminated to switch to a spring crop; the
  harvest → `sell_spot` chain settles cash.

Resolved findings (implementation status and targeted evidence in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status)):

- **F-01 (High):** Per-zone `gddAccrued`, `vernalizationHours`,
  `vernalizationProgress`, `vernalizationSatisfied`, `stageHold` and
  `harvestHorizonNotice` are published by `get_field_status` /
  `get_zone_detail`; the observation builds its `vernalization` list from zones.
- **F-02 (High):** Bounded runs refuse a year-offset crop booking at
  `plant_field` with `OUTSIDE_HARVEST_WINDOW` and
  `enablingTool: 'season --days 730'`; `harvest_field` names the same tool.
- **F-03 (High):** Chilling-short vernalizing stands are terminable for spring
  recovery (healthy corn and mature crops remain refused).
- **F-04 (Medium):** `get_crop_guide` publishes `requiredChillingHours`,
  `soilTempBandC` and `warmNightShare`.
- **F-05 (Medium):** `warm-winter-vernalization-farmer` is registered in
  `COUNTERFACTUAL_LENSES` and prices a positive NAV delta on seed 3.
- **F-06 (Medium):** `plantingWindowGradeCap` carries the planting-window
  haircut into harvest grade (`US No. 2`/`US No. 3` ceilings).
- **F-07 (Medium):** The warm-night share is recalibrated to `0.05`; the
  warm-winter lens exercises the shortfall directly.
- **F-08 (Low):** `vernalizationFraction` is emitted only for vernalizing
  stands.
- **F-09 (Low):** Zoned/fanned replanting without `replant: true` returns the
  `REPLANT_REQUIRED` economics advisory.


## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 9 prompt anchors resolved; 0 missing |
| Cited source files | 17 checked, 0 missing |
| `lat.md` references | 5 checked, 0 unresolved |
| Runtime probes | 5 fixed-seed (`1`) probes (dispatcher + engine) |
| Full-year dispatcher replay | not run (≈2–7 s/tick); calendar replay used |

## Report contents

- [01-orientation.md](01-orientation.md) — chilling readout before and after committing to winter wheat
- [02-chilling-accrual.md](02-chilling-accrual.md) — cold-band accrual, weather derivation, warm-winter algebra
- [03-development-gate.md](03-development-gate.md) — `vernalizationProgress` / `vernalizationSatisfied` gating stage and harvest
- [04-provisional-haircut.md](04-provisional-haircut.md) — planting-window haircut to yield potential and grade; harvest horizon
- [05-recovery.md](05-recovery.md) — replant, spring-crop switch, one real cash outcome
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and file/symbol-level fixes
- [verification.md](verification.md) — anchor checks, probe runs, and limitations

## Method

- Evidence classes: `runtime-probed`, `source-verified`, `doc-verified`,
  `not-probed` (defined in [verification.md](verification.md)).
- Probes (seed `1`): `probes/probe-01-orientation.seed1.ts`,
  `probes/probe-02-chilling-accrual.seed1.ts`,
  `probes/probe-03-development-gate.seed1.ts`,
  `probes/probe-04-window-haircut.seed1.ts`,
  `probes/probe-05-recovery.seed1.ts`, with raw `.out` JSON beside each.
- Scope: agentic winter-crop operations and system functionality only. No weather,
  physics or scoring constants were changed; no `src/`, tests, catalogs,
  configuration or `lat.md/` files were modified.
