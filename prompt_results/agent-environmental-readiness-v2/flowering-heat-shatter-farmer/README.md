# Prompt: The flowering-heat-shatter farmer

Audit of `prompts/environmental-prompts/12-flowering-heat-shatter-farmer.md` against the current `src/` and `lat.md/` tree, with fixed-seed runtime probes (`--seed 1`, field `F-001`) and a cross-seed sensitivity sample. Re-derived 2026-12-28.

## Verdict

**Implemented and verified — ready.**

All 17 report findings are implemented and verified in the current tree (see the Implementation status table in [findings-and-fixes.md](findings-and-fixes.md)). The agent-facing loop is complete: the default zoned farm exposes its crop stand, GDD, projected anthesis band and flowering-heat/shatter alerts; the public forecast resolves the field's climate regime and heat-spike truth; graded flowering heat persists a grain-set factor and prices harvest yield; standing shatter settles with the harvest shatter factor; the `flowering-heat-shatter-farmer` counterfactual now prices real heat/shatter mechanics (`deltaCents: 710496`, `pass: true`); and the remaining medium/low perception, schema, calibration and documentation gaps are closed. The pre-supplied caveat that the grain heat thresholds are "unreachable on the audit seeds" remains incorrect: field-resolved weather on seed 1 reaches the 38 °C corn kill band on day 143 and kills early-planted flowering corn while late planting survives.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 9/9 resolve (files, symbols and callers present) |
| GDD stages reach `flowering` | yes — `stageForGdd` / `stageForStandGdd`; crop→rule stage mapping (`floweringHeatGroup`) resolves corn, soybean, sorghum, small grains, oilseeds, flowers |
| Stage-aware heat factor | yes in `evaluateCropKillGates`; 0.925 for corn at 33 °C, lethal >38 °C |
| Seed-1 field heat reached | 11 days >32 °C; max 38.4 °C on day 143 (one lethal day) |
| Standard corn on seed 1 | planting days 46–76 flower across day 143 and die (`deathCause: 'heat'`); days 86–97 survive |
| Forecast vs field truth (seed 1) | target day 143: field 38.4 °C vs tool forecast p50 26.0 °C, p90 31.7 °C |
| Shatter settlement | corn maturity 240 → harvest 245: factor 0.98, 2% loss, 187.9 bu/ac; harvest 260: factor 0.92, 8% loss, 160.1 bu/ac |
| Lens counterfactual | `runLensCounterfactual('flowering-heat-shatter-farmer', seed 1/2/3, 1 day)` → `deltaCents: 0`, `pass: false` |
| Zoned-field perception | `get_field_status` on two flowering zone stands: `crop: null`, `gddAccrued: 0`, `floweringHotDays: null`, `predictedFloweringDay: null`, no crop alerts |

## Report contents

- [verification.md](verification.md) — evidence classes, anchor table and probe log
- [01-orientation.md](01-orientation.md) — orientation and outlook reads
- [02-stage-tracking.md](02-stage-tracking.md) — GDD stages and anthesis
- [03-planting-steer.md](03-planting-steer.md) — planting date as a heat-avoidance lever
- [04-flowering-heat.md](04-flowering-heat.md) — graded heat and lethal heat
- [05-late-dryness-shatter.md](05-late-dryness-shatter.md) — standing shatter and dryness
- [06-harvest-settlement.md](06-harvest-settlement.md) — bushels, grade and revenue
- [07-profit.md](07-profit.md) — fixed-seed profit and the counterfactual
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes

## Method and evidence classes

- **`runtime-probed`** — calls through `createSession` + `invokeTool` on the public tool surface (seed 1), or `runTick`/`runLensCounterfactual` with the production systems. No live model provider was called; no hand-authored tool input was trusted for settlement.
- **`source-verified`** — symbols and lat.md anchors resolved in the current tree.
- **`derived`** — deterministic simulations using the exported `weatherForField`, `gddForDay`, `stageForGdd`, `FLOWERING_HEAT_RULES` and `floweringHeatYieldFactor` helpers; used for the cross-seed sample where a full 365-day dispatcher run was not repeated.

The full 365-day `end_phase` loop was measured at ~5–6 s/day in this container, so a complete 365-day NAV run with a live agent was not repeated. The delivery-critical paths were exercised with real engine ticks and harvest settlement instead; that limitation is called out where it matters.
