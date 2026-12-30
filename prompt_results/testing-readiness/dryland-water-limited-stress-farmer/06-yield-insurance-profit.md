# 06 — Yield, insurance and profitability

Constraint exercised: `waterStress` / `etDeficitYieldFactor` actually reduce yield;
`claim_prevented_planting` available where applicable; is a dryland year survivable.

## Docs (docs-verified)

- `lat.md/crops.md#Soil` and `#Yield and harvest` — `soil.waterStress`,
  `yield.ts#WATER_STRESS_KY` and `etDeficitYieldFactor` price stage-specific ET deficits with
  `1 − Y/Ym = Ky * (1 − ETa/ETm)`; `waterStressFactor` is advisory only (no production caller).
- `lat.md/crops.md#Crop development` — `etWaterQualityFactor`,
  `waterStressKyDiagnostics`, `etWaterQualityCounterfactual`; the rainfed-versus-irrigated
  comparison; daily quality is a geometric product of stress channels.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — `preventedPlantingCentsForCrop`,
  `settleDuePreventedPlanting`, `preventedPlantingEncumbranceAcresForCrop`;
  `aphYieldFromHistory`.
- `README.md` — one net-asset-value score, 365 days, four phases/day.

## Source (source-verified)

- `src/farmbench/engine/soil.ts#waterStress` (673) — `1 − (waterMm − wiltingPoint)/(FC − WP)`,
  clamped 0..1 (1 = at wilting point, 0 = no stress).
- `src/farmbench/engine/yield.ts#etDeficitYieldFactor` (319) — `max(0, 1 − Ky*(1 − ETa/ETm))`,
  rejecting non-finite/negative ET. `WATER_STRESS_KY` covers corn, soybean, small grain, potato,
  sugar beet, alfalfa, canola, sunflower, sorghum, dry bean, pumpkin and ornamentals.
- `src/farmbench/engine/agronomy.ts#etWaterQualityFactor` (189) is live on the agronomy tick
  (~1979); rainfed and irrigated branches both route through `etDeficitYieldFactor`. The
  irrigated branch uses `ETm * 0.85`, but the existing test
  (`tests/unit/engine/v3-water-irrigation-fixes.test.ts`) uses a deep deficit where both branches
  clamp to 0, so the 0.85 irrigated branch is not actually distinguished.
- `src/farmbench/engine/insurance-engine.ts#preventedPlantingCentsForCrop` (421) —
  `preventedPlantingCents(acres, guaranteeCentsPerAcre, rmaPreventedPlantingFactor(crop))`.
- `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting` (840, phase `M/A/E`) —
  requires a current, effective policy and an active preventing event; settles via the Night pass.
- `src/farmbench/tools/registry/insurance.ts` could not be inspected for the 40-acre enrolment
  limit in detail; `insuredAcresAuthority` rejects `insuredAcres > eligibleAcres` with
  `INVALID_ACRES` (390).

## Runtime (runtime-probed, seed 1)

| Call | Outcome |
|---|---|
| `claim_prevented_planting {fieldId:'F-001'}` | `UNKNOWN_POLICY` (no policy held) — tool is visible and reachable in M/A/E |
| `enroll_insurance` on the 40-acre opening farm | `INVALID_ACRES` when `insuredAcres` (100) exceeds eligible acres (40) |

Unit-test evidence:
- `tests/unit/engine/v3-water-irrigation-fixes.test.ts`: "stage-weighted Ky overlay applies to
  rainfed and irrigated stands" passes → the ET-deficit path reduces quality; "crop and stage map
  onto the Ky table" fails only on a stale `canola` expectation (`waterStressCropIdFor('canola')`
  is now defined).
- `tests/unit/engine/enh-prevented-planting.test.ts`: all 7 tests fail at the helper `enroll()`
  step because they enroll 100 acres against the 40-acre opening farm (now blocked by the acreage
  authority). The prevented-planting settlement code itself is not reached in those runs.

## Profit: is a dryland year survivable?

- The opening farm has 40 acres, 10,000,000 c cash (100,000 budget units) and no water right.
  Its implied farmstead well (25 ML/year ≈ 47.6 LPM) covers only ~0.42 mm/day; buying the river
  surface right (282,000 c) raises that to 80 ML / 315 LPM = 2.80 mm/day, i.e. ~494 mm over
  40 acres for the whole year. So an irrigated corn/soybean year is physically feasible, but the
  annual volume is a genuine cap: 494 mm is about one full irrigation season, not a hedge against
  a drought year.
- Fixed dryland-seam costs are modest relative to 10 M c (right 282 k, winterisation 6 k, frost arm
  18 k); tile drainage (3.8 M c) is the one large optional capital item. A dryland crop can be
  planted (after an explicit frost override on day 1, which carries a 65 % failed-stand risk in
  the probe's −1.8 °C forecast) and grown without irrigation.
- The binding constraint is therefore water volume/flow and calendar weather, not capital — which
  matches the prompt's "water rights, well capacity, frost gates and drainage — not capital or
  labour — are binding". No configuration in this pass was found to be an arithmetic dead end.
- Caveat: the 365-day scripted `--driver scripted_farm_year --seed 1` run did not complete within
  a 300 s CLI window in this environment, so a full-year NAV comparison (dryland vs irrigated) was
  not captured; all conclusions above are from fixed-seed targeted probes and the unit suite.
