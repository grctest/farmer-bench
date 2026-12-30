# Stage 3 — Economic threshold floor

## Stage verdict

**Partially functional (source-verified).** The threshold floor exists, is the single authority (`economicThresholdForSpecies` → `economicThresholdPressure`), is enforced as a damage floor in `wildlifeFieldFactor`, and the default install guard refuses a below-threshold purchase before cash moves. However the threshold and payback are derived from a **season-sum** loss share that the live **per-day** quality path never approaches (VOLE-01), and the threshold is also used as a per-day damage cliff.

## Evidence matrix

| Gate / field | Evidence | Class |
|---|---|---|
| Floor function | `economicThresholdForSpecies` (`wildlife.ts:411`) calls `economicThresholdPressure` (`pests.ts:1146`): `clamp01(cost / (cropValue × maxYieldLossPct × efficacy))`, returns `1` if preventable ≤ 0. | source-verified |
| Vole input values | `maxYieldLossPct = min(MAX_WILDLIFE_DAMAGE_SHARE, damagePerAnimalDay × wildlifeExposureDaysForSpecies('vole'))` = `min(0.18, 0.05 × min(120, 365−0))` = `min(0.18, 6)` = `0.18`. Cheapest control targeting vole is `rodent_control` (1400¢/ac, 0.62). | source-verified |
| Vole threshold | `1400 / (100000 × 0.18 × 0.62) = 1400 / 11160 = 0.12545`, rounded to `0.125`. | source-derived arithmetic |
| Single authority | `economicThresholdForSpecies` is called by `wildlifeFieldFactor` (floor), `wildlifeTreatmentDecision`, `buildObservation` per-species threshold, and `get_wildlife_status` recommendations; no second formula. | source-verified |
| Below-threshold purchase refused | `install_wildlife_control` (`registry/wildlife.ts:134`) passes `requireEconomicPayback: input['advisoryOnly'] !== true`. `installWildlifeControl` returns `{ ok: false, code: 'BELOW_ECONOMIC_THRESHOLD' }` before `postLedgerEntry` when `decision.treat` is false. | source-verified |
| `decision.treat` | `effectivePressure >= economicThreshold && netBenefitCentsPerAcre > 0` (`wildlifeTreatmentDecision`, `wildlife.ts:434`). | source-verified |
| Acre-scaled totals | `preventableLossCents` / `netBenefitCents` returned when `acres > 0`, matching `data` in the install handler and recommendations in `get_wildlife_status`. | source-verified |
| Damage floor | `wildlifeFieldFactor` skips a species entirely when `speciesPressure < economicThresholdForSpecies(id)` (`wildlife.ts:613`). | source-verified |

## Source-derived economics (the VOLE-01 mismatch)

`wildlifeExposureDaysForSpecies('vole') = min(120, 365) = 120`. For every species the product `damagePerAnimalDay × 120` exceeds 0.18, so the `MAX_WILDLIFE_DAMAGE_SHARE` cap **always** binds in the threshold and payback math. Consequently, in `wildlifeTreatmentDecision`:

- `maxLossPct = min(0.18, pressure × 0.05 × 120)`.
- The cap binds as soon as `pressure ≥ 0.18 / 6 = 0.03`.
- At any `pressure ≥ 0.03`, `preventableLossCentsPerAcre = 100000 × 0.18 × 0.62 = 11160` and `netBenefitCentsPerAcre = 11160 − 1400 = 9760` — **independent of pressure**.
- `treat` therefore reduces to `pressure ≥ 0.125` (since netBenefit is always positive).

Meanwhile the live damage path multiplies a **per-day** quality factor `1 − pressure × 0.05 × remaining` into `fieldPestQuality`; `seasonQualityIndex` averages the daily pest category and raises it to the crop sensitivity exponent (corn 0.15, soybean 0.22, potato 0.26, sugar_beet 0.16, alfalfa 0.15 from `CROP_STRESS_WEIGHTS`, `phenology.ts:927`). At `pressure = 1.0` every day of the whole season on corn, the maximum season quality factor is `0.95^0.15 = 0.9923` (0.77% yield loss), never 18%. See Stage 4 for the full table. So the threshold and the `9,760¢/acre` advertised net benefit are not reachable by the live model.

## Source-derived issue: per-day damage cliff

Because `wildlifeFieldFactor` uses the *season-scale* threshold (`0.125`) as a **daily** gate, a real but modest vole pressure (e.g. 0.10) causes **zero** damage on every day, while 0.125 begins damage immediately. This is a discontinuity in a continuous pressure variable; it is documented in `lat.md/precision-agronomy.md` only as a "floor" and may be intended, but it makes the guard's `pressure ≥ 0.125` line coincide with a hard damage jump.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — threshold published in `buildObservation` and `get_wildlife_status`. |
| Reachable | Pass — computed from state constants; no caller input. |
| Executed | Pass by source trace. |
| Effective | Partial — enforced, but mis-calibrated against the live per-day damage path (VOLE-01). |
| Observable | Pass — per-species threshold with pricing control disclosed. |
| Settled / durable | Pass — pure recomputation. |
| Repeatable / economical | Economic viability fails (VOLE-01). |

## Findings tied to this stage

- **VOLE-01** — High, threshold/payback prices an 18% loss the live path never approaches.
- **VOLE-04** — Low, `enforcePayback` / `advisory_only` schema aliases are ignored (relevant to how the guard can be bypassed).
