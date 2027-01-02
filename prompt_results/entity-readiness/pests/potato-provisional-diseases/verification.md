# Verification and evidence ledger

Re-derived 2026-12-29 from the current working tree. Evidence class for every row:
`source-verified` (file read directly). No runtime dispatcher probe, no full test run, and no
live model provider was used. `bun test` and the full check chain were deliberately not run.

## Reference configuration

- Seed: `farmbench` (engine decoder fallback).
- Ruleset: `standard`.
- Opening scenario: standard one-year farm, one potato field, no prior scouting history.
- Horizon: 365 run-days (4 phases/day); second potato season for repeatability.
- No runtime evidence was collected, so no claim below depends on the configuration succeeding.

## Source-symbol verification

All anchors named by the prompt resolve in the current tree. Line numbers are the declaration
lines at the time of this audit.

| Symbol | File | Line | Exported | Live caller count (non-test) |
|---|---|---|---|---|
| `PEST_PROFILES` (incl. `potato_pvy`, `potato_blackleg`) | `src/farmbench/engine/pests.ts` | 339 (445, 460) | yes | many |
| `advancePestPressure` | `src/farmbench/engine/pests.ts` | 87 | yes | 1 (`agronomy.ts:966`) |
| `pestDegreeDaysForDay` | `src/farmbench/engine/pests.ts` | 882 | yes | `field-work-advisory.ts`, `pests.ts` internal |
| `leafWetnessHours` | `src/farmbench/engine/pests.ts` | 910 | yes | `crop-zones.ts`, `field-work-advisory.ts`, `pests.ts` internal |
| `diseaseInfectionPressure` | `src/farmbench/engine/pests.ts` | 1002 | yes | `crop-zones.ts:2087`, `pestDegreeDayPressure` |
| `pestDegreeDayPressure` | `src/farmbench/engine/pests.ts` | 1039 | yes | advisory only (`field-work-advisory`, `observe-alerts`, `observe-views`) |
| `pestAdvisoryPressure` | `src/farmbench/engine/pests.ts` | 1059 | yes | advisory only (`field-work-advisory`) |
| `pestDailyGrowth` | `src/farmbench/engine/pests.ts` | 1186 | yes | **0** (dead export; no test caller either) |
| `pestLossBand` | `src/farmbench/engine/pests.ts` | 1256 | yes | settlement (`pestSettlementEconomics`), observation (`observe-views`) |
| `projectResistanceTrajectory` | `src/farmbench/engine/pests.ts` | 1308 | yes | display only (`observability.ts` `get_spray_stop_status`) |
| `pestTreatmentDecision` | `src/farmbench/engine/pests.ts` | 1097 | yes | `field-work-advisory`, `info-economy`, `observe-alerts`, `pestObservationAlerts` |
| `economicThresholdPressure` | `src/farmbench/engine/pests.ts` | 1146 | yes | `pestTreatmentDecision`, `wildlife.ts:419` |
| `pestSettlementEconomics` | `src/farmbench/engine/pests.ts` | 852 | yes | `crop-completion-harvest.ts:1477`, `crop-zone-commit.ts`, `pestSettledValueFactor` |
| `pestSettledValueFactor` | `src/farmbench/engine/pests.ts` | 727 | yes | `crop-completion-harvest.ts:1448`, `crop-zone-commit.ts:679` |
| `pestCropValueCentsPerAcre` | `src/farmbench/engine/pests.ts` | 715 | yes | `crop-completion-harvest.ts`, `pestObservationAlerts`, advisory, `observation.ts` |
| `pestObservationAlerts` | `src/farmbench/engine/pests.ts` | 749 | yes | `observe-views.ts:7640` |
| `profileForCropState` | `src/farmbench/engine/pests.ts` | 517 | yes | `agronomy.ts`, `crop-zones.ts`, `crop-completion-harvest.ts`, `crop-zone-commit.ts`, observation modules |
| `pestProfileIdsForPressure` | `src/farmbench/engine/pests.ts` | 627 | yes | `agronomy.ts:1758` |
| `treatmentProfileForGuild` | `src/farmbench/engine/pests.ts` | 586 | yes | `registry-work-orders.ts:2372`, `agronomy.ts:825` (via `weedCompletionCharges`) |
| `pestTreatmentChargeCents` | `src/farmbench/engine/pests.ts` | 295 | yes | `registry-work-orders.ts:2374`, `agronomy.ts:852/861` |
| `cropWeatherStress` | `src/farmbench/engine/crop-zones.ts` | 2000 | yes | `agronomy.ts` tick |
| `fieldMoaResistance` / `fieldMoaResistanceDetail` | `src/farmbench/engine/agronomy.ts` | 627 / 645 | yes | tick, gates, observation, invariants |
| `resistanceFactorAfterSpray` | `src/farmbench/engine/application-constraints.ts` | 1814 | yes | `agronomy.ts` (2), `spatial-nutrients-spray-health.ts:872`, `observe-alerts.ts:4807` |
| `beneficialSuppression` / `cropRelevantBeneficialSuppression` / `beneficialFieldFactor` | `src/farmbench/engine/beneficials.ts` | 489 / 464 / 412 | yes | live settlement quality + scouting read |
| `wildlifeFieldFactor` / `economicThresholdForSpecies` | `src/farmbench/engine/wildlife.ts` | 595 / 411 | yes | agronomy quality, scouting, alert |
| `pestForecastAlerts` / `fieldDecisionProjection` | `src/farmbench/engine/observe-alerts.ts` | 2445 / 3856 | yes | `observe-views.ts` tail / `observe.ts:6153` |
| `buildObservation` | `src/farmbench/engine/observe.ts` | 5509 | yes | public observation path |
| `runTick` | `src/farmbench/engine/tick.ts` | 83 | yes | runner |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | 256 | yes | every tick |
| `scoreFarmRun` | `src/farmbench/engine/scoring.ts` | 1408 | yes | runner |

## Profile constants check (`source-verified`)

| Field | `potato_pvy` | `potato_blackleg` | Matches prompt |
|---|---|---|---|
| baseTempC / upperTempC | 10 / 30 | 7.2 / 27 | yes |
| degreeDayThreshold | 420 | 360 | yes |
| leafWetnessThresholdHours | absent (defaults 12) | 14 | yes |
| treatmentCostCentsPerAcre | 3800 | 3200 | yes |
| treatmentEfficacy | 0.55 | 0.50 | yes |
| maxYieldLossPct | 0.30 | 0.28 | yes |
| susceptibleStages | emergence, vegetative | emergence, vegetative | (not in prompt; source-verified) |
| provisional | true | true | yes |

## Key arithmetic (source-derived, not runtime evidence)

- Potato crop value: `yield_ceiling 550 cwt/ac × base_price 1,200¢/cwt = 660,000¢/acre`
  (`src/farmbench/catalog/data/crops/potato.json`; read via `pestCropValueCentsPerAcre` at
  `crop-completion-harvest.ts:1481`).
- PVY economic threshold: `3800 / (660000 × 0.30 × 0.55) = 0.0349`.
- Blackleg economic threshold: `3200 / (660000 × 0.28 × 0.50) = 0.0346`.
- Late-blight economic threshold for comparison: `4200 / (660000 × 0.50 × 0.70) = 0.0182`.
- Rain wetness: `min(24, precipMm × 2.5)`; dew: `min(10, max(0, 12 − tMin)/100 × humidity × 1.5)`;
  final wetness is `max(rainHours, dewHours)` clamped 0..24.
- `diseaseInfectionPressure = clamp(thermal × wetness × canopy × (0.6 + 0.4 × inoculum))` with
  `wetness = clamp((leafWetnessHours − threshold×0.5) / threshold)`.

## Unresolved / not verified

- No fixed-seed dispatcher probe was approved, so no `runtime-probed` claim is made for any stage.
- Economic viability of a PVY/blackleg season cannot be stated: the entity has no settlement path.
- `potato_blackleg` reachability was established by source analysis of the selector tie-break,
  not by replay.

## Implementation verification (2027-01-02)

Commands actually run against the fixed tree and their results:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/pests-potato-provisional-diseases.test.ts` | PASS — 13 tests, 0 fail |
| `bun test tests/unit/entity-readiness/pests-potato-provisional-diseases.test.ts tests/unit/entity-readiness/pests-potato-late-blight.test.ts` | PASS — 25 tests, 0 fail |
| `bun /tmp/probe-potato.ts` (fixed-weather `cropWeatherStress` probe) | PASS — emergence `infectionPressure` 0.21, wetness 24, selector returns `potato_blackleg`; vegetative returns `potato_late_blight` |
| `lat check` | Completed — 334 pre-existing shared-tree errors; none reference `lat.md/precision-agronomy.md` or `lat.md/tools.md` |
| `bun run types` | Environment-limited — `tsc --noEmit` did not finish within a 90 s timeout on the shared parallel tree (killed by SIGTERM); touched-module type coverage came from `bun test` compilation |
| `bunx biome check <touched files>` | Our added lines are formatted; pre-existing shared-tree warnings/errors remain in shared files (unrelated lines) |

New regression coverage lives in
`tests/unit/entity-readiness/pests-potato-provisional-diseases.test.ts`:
F-01 harvest settlement, F-02 weather ranking, F-03 treatment pricing, F-04 observation alert,
F-05/F-06 provisional disclosure and stage window, F-07 `pestDailyGrowth`, F-08 provenance rows.

Golden/reference note: behaviour changed for early-emergence potato disease selection and
treatment pricing; any golden or reference-year artifact encoding the old insertion-order
provisional tie-break is stale. Regeneration was not run per instructions.
