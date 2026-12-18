# corn → soybean rotation seam — FarmBench individual-entity readiness audit

**Seam under audit:** a corn year's nutrient draw and continuous-corn penalty handed
to the following soybean year as a legume credit, and the operationally important
reverse direction (soybean breaking a corn streak / a legume predecessor raising the
next crop's establishment).

**Prompt:** `prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md`
**Report folder:** `prompt_results/entity-readiness/crops/corn-soybean-rotation-seam/`

## Persona and evidence configuration

| Parameter | Recorded value | Source |
|---|---|---|
| Fixed seed | `3` (the only reference-profitable seed in the published year) | committed-artifact (`CHANGELOG.md` reference-year notes); recorded only, **not executed** |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#DEFAULT_CONFIG.rulesetId` (source-verified) |
| Opening scenario | canonical working 365-day farm, standard opening strip zones on every field | `README.md`; `lat.md/crops.md#Crops and soil`; `src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField` |
| Horizon | 365 days / 4 phases / 1,460 ticks | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`, `#TICKS_PER_CROP_YEAR` |
| Runtime probe | **Not performed** — no dispatcher probe, no tests, no live provider | operator constraint |

Evidence labels used below: **source-verified** (derived from current source/docs),
**committed-artifact** (dated published evidence, not proof of today's behavior),
**runtime-probed** (none in this audit), **historical** (prior report in this folder).

## Overall verdict

- **Overall: Partially functional.**
- **Technical support:** field history is written once per crop-year, bounded to four
  seasons and invariant-checked; the corn N/P/K removal debit and the soybean legume
  credit both reach persisted soil and NAV; the rotation-establishment factor is live
  through the plant work order's `seedQuality`. **One High gap:** the documented
  5/10/15% continuous-corn yield ceiling is applied only on the unzoned harvest path;
  the default zoned (`realism_v1`) harvest path bypasses it and uses a different,
  compounded rotation multiplier. One Medium coherence gap: the flat 40 lb/ac soybean
  credit is decoupled from the settled N balance.
- **Economic viability: not established.** No runtime run was performed; the seed-3
  profitability figure is a committed artifact of a scripted driver, not evidence
  that this seam is profitable or that an agent can realize it through the public
  tool surface.

## Stage index

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | History write | **Fully functional** (one Low caveat) | [stage-1-history-write.md](stage-1-history-write.md) |
| 2 | Continuous-corn penalty | **Partially functional** (High finding RS-A) | [stage-2-continuous-corn-penalty.md](stage-2-continuous-corn-penalty.md) |
| 3 | Rotation acceptance / establishment | **Fully functional on the documented advisory path** (two Low dead-code caveats) | [stage-3-rotation-acceptance.md](stage-3-rotation-acceptance.md) |
| 4 | Nutrient hand-off | **Partially functional** (Medium finding RS-B) | [stage-4-nutrient-handoff.md](stage-4-nutrient-handoff.md) |
| 5 | Repeatability | **Not verifiable** (source supports it; no runtime run) | [stage-5-repeatability.md](stage-5-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | RS-A |
| Medium | 1 | RS-B |
| Low | 4 | RS-C, RS-D, RS-E, RS-F |

## Entity anchors (source-verified)

- `src/farmbench/engine/field-history.ts#withFieldHistory`, `#withFieldHistoryOncePerCropYear`,
  `#cropHistorySequence`, `#yearsSinceHistoryCrop`, `#rotationAcceptance`,
  `#plantingRotationQuality`, `#withPlantingHistoryQuality`.
- `src/farmbench/engine/yield.ts#consecutiveCornSeasons`, `#continuousCornFactorForHistory`,
  `#continuousCornYieldFactor`, `#harvestedYield`.
- `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`,
  `#applyCropNutrientUptake`; `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction`,
  `#NUTRIENT_REMOVALS`.
- `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC` (soybean = 40),
  `#zoneHarvestYieldPerAcre`; `src/farmbench/engine/crop-zone-commit.ts#ZONE_DE_OPS`.
- `src/farmbench/engine/scheduler/index.ts#runPhase/night completion` (zoned harvest
  skip at the `!(deGated && deZoned)` guard).
- `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots`.
- `src/farmbench/engine/scoring.ts#soilQualityCents` (soil N/P/K → NAV).
