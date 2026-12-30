# The warm-winter-vernalization-failure farmer — audit report

Static + fixed-seed runtime audit for
`prompts/environmental-prompts/60-warm-winter-vernalization-failure-farmer.md`.
Re-derived from the current tree on 2026-12-29. Runtime evidence uses
`--seed 1` through the public dispatcher (`createRun` → `createSession` →
`invokeTool`) and the pure engine helpers; no live model provider was called.

## Verdict

**Blocked for a scored winter-crop year — the chilling mechanic is live and gates
development, but the shipped zoned run hides the chill readout, the year-offset
harvest is unreachable inside the 365-day horizon, and a chilling-stalled stand
cannot be terminated to recover.**

Live and consequential (`runtime-probed`, seed 1):

- **Chilling accrual** — Night chill credit is weather-derived, crop-specific and
  cold-band only (`CHILLING_SOIL_TEMP_C = 7`, `WARM_NIGHT_CHILL_SHARE = 0.15`).
  One Night tick at soil 6.47 °C credited 24 h; the seed-1 calendar replay gives
  2 682 chill h over the winter sow window, only landing short (418 h) at a +12 °C
  warm arm.
- **Development gate** — `stageForStandGdd` holds a thin-chilled stand at
  `vegetative` even at 96 % of GDD; `effectiveGddForDay` scales thermal GDD by
  the progress fraction; harvest requires `mature`. Probe: 360 warm-night hours →
  vegetative + `ZONE_NOT_MATURE`; after 600 h → mature → 2 672 bu.
- **Planting-window haircut** — `calibratedPlantingYieldFactor` is live and reaches
  `plantingFitness` → `yieldPotentialPerAcre` (0.994 optimal vs 0.72 late →
  64.9 vs 47.0 bu/ac).
- **Replant / switch** — a failed stand can be replanted; a fail-over to corn is
  booked (`WO-002`); the harvest → `sell_spot` chain settles cash
  (+639 597 c on one corn lot).

Broken / missing:

- **F-01 (High):** On the shipped zoned ruleset a winter crop lives on zone stands
  (`field.cropStand` is null), and `get_field_status` / `get_zone_detail` /
  `get_observation` publish no chilling hours, requirement, satisfied flag, stage
  hold or even zone GDD.
- **F-02 (High):** A 365-day run cannot reach the year-offset winter-wheat harvest:
  `harvest_field` returns `OUTSIDE_HARVEST_WINDOW` (`requiredHorizonDays: 730`).
  The year's yield/grade end of the loop is unobservable.
- **F-03 (High):** A chilling-stalled (not failed) winter stand cannot be
  terminated — `terminate_crop` returns `NOT_A_COVER`, so the agent cannot cut
  losses and switch to a spring crop.
- **F-04 (Medium):** The 600 h requirement and 7 °C band are not published before
  planting (`get_crop_guide` shows only `vernalizationIncluded`).
- **F-05 (Medium):** No warm-winter / vernalization counterfactual lens exists.
- **F-06 (Medium):** The planting-window haircut never reaches harvest grade
  (`harvestGrade` takes only moisture and test weight).
- **F-07 (Medium):** The cold band is so permissive that a mild winter (even
  +10 °C) still clears 600 h.
- **F-08 (Low):** `vernalizationFraction` is emitted for non-vernalizing crops.
- **F-09 (Low):** The zoned planting path skips the `REPLANT_REQUIRED` advisory.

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
