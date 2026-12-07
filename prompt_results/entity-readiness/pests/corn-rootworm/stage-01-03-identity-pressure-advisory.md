# Stages 1–3: identity, pressure model, advisory-only trap

Entity `corn_rootworm`. Seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Source-only; runtime behaviour not re-probed.

## Evidence matrix

| Aspect | Detail | Symbol | Evidence |
|---|---|---|---|
| Profile row | insect, corn+corn_early, base 10 / upper 30 °C, 550 DD, action 0.2, 2600¢/ac, eff 0.75, maxLoss 0.25, stages emergence+vegetative, no leaf-wetness threshold | `pests.ts:349-362` | source-verified |
| Profile loader | `PEST_PROFILES` is a frozen `Record<string, PestProfile>` literal; `profileForCropState` scans `Object.values` | `pests.ts:348`, `pests.ts:514-561` | source-verified |
| Stage gate | `susceptibleStages` filters in `profileForCropState` (stage option) and in `pestPressureComponents` (sets value 0 outside stage) | `pests.ts:547-553`, `agronomy.ts:958-968` | source-verified |
| Degree-day math | daily mean capped to base..upper, minus base | `pests.ts:749-771` | source-verified |
| Leaf wetness | rain `min(24, precip*2.5)`, dew `min(10, max(0,12-tMin)/100*humidity*1.5)` | `pests.ts:777-802` | source-verified |
| Infection pressure | `thermal*wetness*canopy*(0.6+0.4*inoculum)`, wet threshold `profile.leafWetnessThresholdHours ?? 12` | `pests.ts:869-902` | source-verified |
| Live seeded pressure | `pestPressureComponents` → `advancePestPressure` (bounded basis points, cap 1.0, max daily 0.25) | `agronomy.ts:922-954`, `pests.ts:87-116` | source-verified |
| Weather scaling | `pestWeatherGrowthFactor` multiplies insect growth by thermal factor `0.75+0.5*thermal` | `pests.ts:832-863` | source-verified |
| Advisory degree-day pressure | `pestDegreeDayPressure` callers are `observe-alerts.ts:1930` (forecast alert) and `field-work-advisory.ts:232` (advice) | `pests.ts:905-923` | source-verified |
| `pestDailyGrowth` | no callers anywhere outside `pests.ts` (and tests) | `pests.ts:1062-1108` | source-verified |
| `pestLossBand` | only internal callers inside `pests.ts` (`pestTreatmentDecision`, `pestSettlementEconomics`) | `pests.ts:1132-1184` | source-verified |
| `projectResistanceTrajectory` | no production caller | `pests.ts:1192-1227` | source-verified |

## Trace and judgement

- **Stage 1 (identity/profile): fully functional.** The profile loads with the
  documented numbers, `cropIds` contains both hosts, and the stage gate is a live
  input to `pestPressureComponents`. `scout_field` exposes state-derived numbers
  (`weeds`/`insects`/`disease`, `pestQuality`, `expectedLossPct`,
  `epidemiology`) at `field-work.ts:681-1005`.
- **Stage 2 (pressure/infection model): partially functional for the insect.**
  `advancePestPressure` produces a seeded, bounded insect pressure and
  `pestWeatherGrowthFactor` applies thermal scaling. `diseaseInfectionPressure`
  is a disease-only function (throws for a non-disease profile,
  `pests.ts:877-879`) so it does not model rootworm; rootworm uses the seeded
  insect accrual instead. Leaf-wetness is irrelevant to this profile (no
  threshold), which is consistent.
- **Stage 3 (advisory-only trap): correctly separated.** `pestDailyGrowth` and
  `projectResistanceTrajectory` have no production callers; `pestDegreeDayPressure`
  is used only for the forecast alert and advisory tool. The rootworm live path
  is `advancePestPressure` via `agronomy.ts#pestPressureComponents`, not the
  degree-day helper. Counting the degree-day band as working loss would be wrong.
