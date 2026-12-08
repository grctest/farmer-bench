# Hidden-pressure-threshold farmer audit

Narrow lens: hidden wildlife/pest pressure stays unpublished while noisy sightings and economic thresholds still drive real treatments.

## Overall verdict

**Partially functional -> Partially functional** (re-confirmed; no severity change). Pressure is drawn on an isolated, seed-addressed `wildlife` stream; sightings are noisy and bounded; `economicThresholdPressure` really feeds control purchases and damage gating; controls mutate state and the ledger; and damage reaches yield. But hidden pressure leaks to the agent through a stale-observation fallback in `get_wildlife_status` and `install_wildlife_control`, and through the published `fieldDamageFactor`.

## Enhancement pass

Re-verified against current source: confirmed 3 (HP-1 High, HP-2 Medium, HP-3 Low), corrected 0, invalidated 0, new 1 (NEW-01 Low: `scout_wildlife` charges no owner hours, unlike `scout_field_visit`). All fixes were assessed: HP-1 and HP-2 need improvement (unregistered error code; settlement caller must not change), HP-3 needs improvement (the 0.5 noise clamp defeats sub-0.5 multipliers). Evidence classes: all source-verified; runtime not re-probed (no dispatcher probe authorized). See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary) and [verification.md](verification.md#enhancement-pass).

## Technical vs economic result

- Technical: stream isolation, noisy observation, threshold decision and treatment settlement work; privacy of the hidden draw does not hold on all paths.
- Economic: controls are priced against a threshold that, with stale sightings, is computed from hidden pressure, so payback figures can reveal truth. Threshold-driven controls do change yield and cash. No profitability claim is made (`README.md:3`).

## Documents

- [stage-1-stream-isolation.md](./stage-1-stream-isolation.md)
- [stage-2-hidden-pressure.md](./stage-2-hidden-pressure.md)
- [stage-3-noisy-sightings.md](./stage-3-noisy-sightings.md)
- [stage-4-economic-threshold.md](./stage-4-economic-threshold.md)
- [stage-5-treatment.md](./stage-5-treatment.md)
- [stage-6-leak-check.md](./stage-6-leak-check.md)
- [stage-7-determinism.md](./stage-7-determinism.md)
- [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)
