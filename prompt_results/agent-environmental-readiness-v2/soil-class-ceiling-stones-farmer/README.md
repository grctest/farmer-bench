# Prompt: The soil-class ceiling stones farmer

Audit report for `prompts/environmental-prompts/08-soil-class-ceiling-stones-farmer.md`, re-derived from the current `src/` and `lat.md/` tree on 2026-12-28. This run adds fixed-seed runtime probes of the public tool surface (seed `1`) to the prior source-only verification.

## Verdict

**Ready — all nine findings from the 2026-12-28 audit are implemented at the root cause and verified with targeted checks.** The wet-compaction gate is reachable, `recommend_lime` and field-scoped `get_soil_report` are callable through the public schema boundary, stone picking is discoverable from the observation, the counterfactual lens exercises class and stale-lime seams, whole-field and zoned harvest apply stone dockage once through the same grading factor, lime re-tests share one availability-date selector, and the soil-grading docs match the code.

| Axis | Verdict |
|---|---|
| Soil-class orientation | Works; `get_soil_report` exposes class + ceiling + provenance and accepts `field_id`/`fieldId` |
| Class ceiling on settled yield | Works for whole-field and zoned planting; proven by `plantZone`/`yieldPotential` probes |
| Wet-ground compaction uplift | Works; wet base and uplift share the reachable plant-available wetness basis (≥ 0.85), including forced passes |
| Stone damage / bruise dockage | Live at harvest; single value-factor channel on both paths; `stonePick` hint shown in observation |
| Stale lime drag | Live in engine and observation; re-test date shared everywhere; `daysUntilStale` exposed |
| Profit | Grading is consequential at plant/harvest; fixed-seed 10-day lens delta = +187,457¢ after class+lime arms; full 365-day scripted year was not re-run within budget |

## Stage map

| Stage | Document | Status |
|---|---|---|
| 1 | [01-soil-class-orientation.md](01-soil-class-orientation.md) | Ready — field scope + provisional provenance fixed |
| 2 | [02-class-ceiling-on-plan.md](02-class-ceiling-on-plan.md) | Ready — including the zoned path; lens now varies the class |
| 3 | [03-wet-compaction.md](03-wet-compaction.md) | **Ready** — wet branch `F-01` fix implemented and verified |
| 4 | [04-stone-damage-harvest.md](04-stone-damage-harvest.md) | Ready — stone-pick hint + single dockage channel |
| 5 | [05-stale-lime-drag.md](05-stale-lime-drag.md) | Ready — `recommend_lime` callable; shared re-test date; staleness readout |
| 6 | [06-profit.md](06-profit.md) | Ready for grading seams; full 365-day scripted rerun not completed |

Supporting documents: [verification.md](verification.md) and [findings-and-fixes.md](findings-and-fixes.md).

## Evidence summary

| Check | Result |
|---|---|
| Cited source anchors present/exports | 5/5 resolved |
| Source files cited | 6/6 present |
| `lat.md` references resolved | 6/6 |
| Static zero-caller symbols | 0 |
| Fixed-seed runtime probes (`seed=1`) | Passed for orientation, class ceiling, compaction maths, lime staleness, stone risk, and the updated lens counterfactual |
| Full 365-day scripted run | Timed out in this environment; not claimed as runtime-probed |

## Method

- Evidence classes: `source-verified` for every anchor; `runtime-probed` only for the paths listed in [verification.md](verification.md).
- Runtime probes used `createRun({ seed: 1 })` + `createSession` + public `invokeTool` calls, plus direct calls of the same engine functions settlement uses (`soilClassYieldMultiplier`, `compactionUplift`, `compactionAfterPass`, `stoneBruiseDockagePct`, `stoneQualityFactor`, `limeStaleStatus`, `soilGradingQualityFactor`) and the fixed-seed lens runner.
- No live model provider was invoked. The implementation pass modified `src/`, tests, catalog registers and `lat.md/` as listed in [findings-and-fixes.md](findings-and-fixes.md).
