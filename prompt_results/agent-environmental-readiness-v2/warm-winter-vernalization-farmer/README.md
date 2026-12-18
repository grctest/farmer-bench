# Warm-winter vernalization failure — environmental readiness audit (re-audit)

Lens: a warm winter fails the chilling requirement so a winter crop never joints and heads,
independent of calendar GDD. Persona: an AI agent running one fixed-seed 365-day season through
the public tool surface (no live model provider), restricted to a winter crop.

Evidence labels: **source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (**none**); **historical** = CHANGELOG/lat.md past
change. No runtime probe, test run or full-season simulation was executed for this re-audit.

## Verdict

**NOT READY for this lens.** The chilling gate is real and now accrues from a persisted Night
counter, but the lens's defining failure cannot occur with the shipped constants (the flat
warm-night share guarantees 600 h within 167 nights, months before heading), the only winter crop
cannot settle a cash outcome inside the 365-day season and cannot be cleared from the field, and
several reads/harvest seams around the gate disagree or point at a CLI command the agent cannot
call.

Counts: 1 Critical, 2 High, 5 Medium, 5 Low open. Against the previous audit: 1 resolved
(F2), 1 partially resolved (F1), 3 still present (F3-F5), 9 new.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Progress/satisfied published after planting; requirement and warm-night share are not published before it. |
| 2 | Chilling accrual | [02-chilling-accrual.md](02-chilling-accrual.md) | Persisted Night counter works, but the 3.6 h warm-night floor makes 600 h unavoidable. |
| 3 | Development gate | [03-development-gate.md](03-development-gate.md) | Stage clamp and GDD scaling are live; photoperiod is fed run days into a Jan-based formula. |
| 4 | Provisional haircut | [04-provisional-haircut.md](04-provisional-haircut.md) | Planting fitness reaches yield potential; no vernalization limiter and NAV ignores feasibility. |
| 5 | Recovery | [05-recovery.md](05-recovery.md) | Failed stands replant; a healthy stalled winter stand cannot be terminated. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Key sources

`src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`,
`#stageForStandGdd`, `#vernalizationProgress`, `#vernalizationSatisfied`,
`#effectiveGddForDay`, `#solarGddModifier`, `#advanceCropStandTick`;
`src/farmbench/engine/chill-photoperiod.ts#CHILLING_SOIL_TEMP_C`,
`#WARM_NIGHT_CHILL_SHARE`, `#nightChillHoursForSoilTemp`, `#dayLengthHours`;
`src/farmbench/engine/agronomy.ts#chillingHoursSincePlanting`,
`#WINTER_WHEAT_CHILLING_HOURS`, `#quarterlyCropGdd`, `#createAgronomySystem`;
`src/farmbench/engine/crop-zones.ts#advanceZoneTick`, `#advanceAllZones`, `#isZoneMature`;
`src/farmbench/engine/crop-completion.ts#advanceFieldCrop`, `#applyPlantCompletion`;
`src/farmbench/tools/registry/observability.ts#getFieldStatus`;
`src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop`;
`src/farmbench/engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS`;
`src/farmbench/engine/crop-valuation.ts#growingCropValueCents`;
`src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`;
`lat.md/crops.md#Crop development`, `lat.md/weather.md#Daily weather`,
`lat.md/spatial-realism.md#Field zones`.
