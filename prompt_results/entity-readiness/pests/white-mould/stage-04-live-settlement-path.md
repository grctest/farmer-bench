# Stage 4 — Live settlement path

**Verdict: Partially functional.** Persisted white-mould pressure does reach crop
quality and the harvested lot, but **not through `sclerotiniaHarvestSettlement`** —
that path is explicitly dry-bean/sunflower only (WM-05). The soybean loss is booked
through the generic corn/soy disease branch, and its treatment relief is a hard-coded
0.3 pressure cut rather than the published 0.55 efficacy (WM-01).

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `advancePestPressure`, `diseaseInfectionPressure`, `sclerotiniaDiseasePressure` exported and reachable. |
| R | pass | Reached from `agronomy.ts#createAgronomySystem` and harvest completion with state-derived inputs. |
| X | pass | Agronomy runs each phase; harvest completion runs on the `harvest_crop` work-order completion. |
| F | partial | Loss reaches the lot, but the sprayed relief term disagrees with the profile efficacy (WM-01). |
| O | pass | Pressure stamped in `harvestReport.infectionPressure` and field status. |
| S | pass | `cropStand.infectionPressure` and `cropQuality.settledPestProfileId` persist across ticks. |
| P | not re-probed | No fixed-seed season replay executed. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Daily advance | `pests.ts#advancePestPressure` 87–116 | source-verified | Bounded basis-point accrual; called from `agronomy.ts:940`. |
| Profile selection | `agronomy.ts` 1663–1678; `pests.ts#profileForCropState` | source-verified | `settledProfile` from pressure + stage; white_mould for soybean flowering/grain_fill. |
| Infection driver | `crop-zones.ts#cropWeatherStress` 1913–1946 | source-verified | `diseaseInfectionPressure(...) * (recentFungicide ? 0.3 : 1)`. |
| Persist | `agronomy.ts` 1980–1982, 2066–2081, 2081 | source-verified | Telemetry + `settledPestProfileId` stamped at Night. |
| Sclerotinia path | `crop-completion-harvest.ts#sclerotiniaHarvestSettlement` 290–352 | source-verified | **Returns neutral for soybean** (guard at 305–312); used only for `dry_bean`/`sunflower` (1214–1223). |
| Soybean disease branch | `crop-completion-harvest.ts` 1189–1213 | source-verified | `diseasePressure = stand.infectionPressure`; `profileForCropState` → `diseaseSeverityYieldFactor(pressure, profile.maxYieldLossPct)`. |
| Value fold | `crop-completion-harvest.ts` 1367–1379, 1465–1469 | source-verified | `diseaseFactor` multiplies `settledValueFactor` → lot `valueCentsPerUnit`. |
| Economics stamp | `crop-completion-harvest.ts` 1389–1398, 1580 | source-verified | `pestEconomics` recorded on lot; does **not** drive `valueCentsPerUnit` for diseases. |

## Complete trace

- **Sclerotinia path is not the soybean path.** `sclerotiniaHarvestSettlement`
  checks `cropId !== 'dry_bean' && !== 'sunflower'` and returns
  `{diseaseFactor:1, diseaseGrade:null, diseasePressure:0, sprayedProtectant:false}`
  for every other crop (305–312). It also prices wetness with the
  `dry_bean_sclerotinia` 12 h threshold (`pests.ts:680`), not white_mould's 16 h.
  Its live caller is only the `dry_bean`/`sunflower` branch at 1214–1223.
- **Actual soybean path:** in the `corn|corn_early|soybean` branch (1189–1213), when
  `(stand.infectionPressure ?? 0) > 0`, `diseasePressure = stand.infectionPressure`;
  `profileForCropState(crop.id, {weeds:0,insects:0,disease:diseasePressure}, {stage,
  persistedProfileId: field.cropQuality?.settledPestProfileId})` resolves the profile.
  The Night-stamped `settledPestProfileId` wins even if harvest stage is `mature`
  (`pests.ts:546`), so white_mould's 0.22 max loss is used, not the 0.25 generic default.
- **Engine mutation:** `diseaseFactor = diseaseSeverityYieldFactor(diseasePressure,
  profile?.maxYieldLossPct)` (`yield.ts:457–468`: `1 − pressure × maxLoss`), grade
  `US No. 2` when `diseaseFactor < 0.92` (1213), and `diseaseFactor` is a factor in
  `settledValueFactor` (1372) → `valueCentsPerUnit` (1467).
- **Treatment effect:** `cropWeatherStress` scales infection pressure by `0.3` when
  a recent fungicide is present (`crop-zones.ts:1946`). The published 0.55 efficacy
  is used only in `pestSettlementEconomics`/`pestLossBand` and stamped as
  `pestEconomics`; `pestValueFactor` is forced to `1` for disease profiles
  (`crop-completion-harvest.ts:1358–1366`). Hence the realized sprayed loss reduction
  (~70%) differs from the stamped/advertised 55% — WM-01.
- **Scheduler/Night:** agronomy stamps `settledPestProfileId` only at `phase === 'night'`
  (2066–2069). Harvest settlement runs when a `harvest_crop` work order completes.
- **Observation:** `harvestReport.infectionPressure` (1561–1563) and `get_field_status`
  publish the same persisted pressure; `pestObservationAlerts` publishes a threshold alert.

## Findings

- **WM-01 (High):** treatment relief at harvest uses a hard-coded 0.3 multiplier,
  not `PEST_PROFILES.white_mould.treatmentEfficacy = 0.55`; `pestEconomics` stamped on
  the lot disagrees with the realized value factor.
- **WM-05 (Medium):** the "Sclerotinia settlement" live path does not cover soybean
  white mould; prompt/doc framing is stale for this entity.

Both fixes and regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

The prior claim "sclerotiniaDiseasePressure → sclerotiniaHarvestSettlement" being the
white-mould live path is **corrected**: it is live for dry bean/sunflower only. The
prior "live settlement fully functional" verdict is qualified by WM-01/WM-05.

**Evidence class:** **source-verified**; no runtime probe.
