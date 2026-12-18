# Findings and fixes — sorghum

Severity per the shared consequence contract: **Critical** (state corruption, harness crash, money mint,
core-loop blocker), **High** (major missing consequence, exploitable bypass, material compliance or
valuation failure), **Medium** (partial mechanic, hidden state, material agent friction), **Low**
(localized schema/document/helper drift). All findings are source-derived; none was runtime-probed.

## Resolved since prior audit

| Prior finding | Current status | Implementing symbol / evidence |
|---|---|---|
| Prior F1 (High): unharvested sorghum writes no carry-over marker | **Still open**, and the underlying producer is also dead | `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` still lists only `pumpkin`/`dry_bean`; `#withPlantingHistoryQuality` still has no caller. See F3 and F4 below. |
| Prior F2 (Low): drought hedge is a single overall band with no stage nuance | **Still open** | `src/farmbench/engine/yield.ts#WATER_STRESS_KY.sorghum = { overall: 0.65 }`; `#waterStressStageFor` returns `overall` for every sorghum stage. See F6 below. |

No old finding is resolved by current source; the prior audit's claims were not used as current truth.

---

## F1 (High) — Sorghum has no pest/disease profile, so pest and disease consequences never reach the lot

- **Where:** `src/farmbench/engine/pests.ts#PEST_PROFILES` (no profile names `sorghum` in `cropIds`),
  `#profileForCropState` (returns `undefined` for sorghum), `#pestSettledValueFactor`;
  `src/farmbench/engine/crop-zones/src` infection bootstrap (`candidateProfile` /
  `infectionPressure`, returns 0 when no disease profile); `src/farmbench/engine/crop-completion-harvest.ts`
  disease settlement branches (corn/corn_early/soybean, potato, dry_bean/sunflower, barley, wheat)
  exclude sorghum.
- **Caller chain:** agronomy tick → `fieldPestQuality` (generic daily pressure with the 0.55 floor,
  no profile-specific treatment reset) → harvest `applyHarvestCompletion` (no sorghum disease factor)
  → lot grade/value → `settledLotPriceCents`.
- **Persisted before/after:** before, a sorghum stand under high leaf wetness has
  `stand.infectionPressure` absent/0, no pest alert, and `diseaseFactor = 1` at harvest. After the fix,
  a profile-driven `infectionPressure > 0` persists in telemetry, harvest applies
  `diseaseSeverityYieldFactor`, and the lot grade can be capped at `US No. 2`/`sample`.
- **Ledger/NAV effect:** currently none from disease (no loss is booked). After the fix, a lower lot
  value/higher grade discount flows into NAV and sale cash; no new posting type is needed.
- **Evidence class:** source-verified.
- **Exact fix:** add at least one non-provisional sorghum profile (for example a sorghum aphid insect
  profile and a sorghum head-mould/charcoal-rot disease profile) to `PEST_PROFILES` with
  `cropIds: ['sorghum']`, base/upper temperatures and susceptible stages; add a sorghum branch to
  harvest disease settlement using `profileForCropState`; bind every magnitude to a `SOURCE_REGISTER`
  row and a `CALIBRATION_BANDS` entry. Do not reuse corn's profile by alias.
- **Positive regression:** seed 1, plant sorghum on `F-001`, force a wet canopy, no spray → assert
  `stand.infectionPressure > 0`, harvest lot `diseaseFactor < 1`, grade ≤ `US No. 2`, and one balanced
  posting.
- **Negative regression:** the same field with a completed labelled fungicide pass → pressure at most
  0.3× untreated and no second posting; a corn lot's disease settlement hash is unchanged.

## F2 (Medium) — Wet sorghum settles with no elevator scale shrink and a flat drying fee

- **Where:** `src/farmbench/catalog/data/grain-handling.json` sorghum profile
  (`elevator_shrink_pct_per_moisture_point: null`,
  `elevator_drying_fee_cents_per_bu_per_point: null`); consumers
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`scaleShrinkRate`, `dryingFeeRate`),
  `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`, shrink rate), and
  `src/farmbench/engine/elevator.ts#elevatorScaleShrink`, `#elevatorDryingFeeCents`.
- **Caller chain:** `sell_spot`/`settle_elevator` → profile lookup (`marketCrop('sorghum') = 'sorghum'`)
  → `elevatorScaleShrink(..., null)` → shrink 0; `elevatorDryingFeeCents(..., 8)` → flat fee.
- **Persisted before/after:** 1,000 bu at 18% moisture: before, paid quantity 1,000 bu, drying fee 8¢/bu;
  after a published 1.3–1.4%/point rate, paid quantity ≈ 946 bu and fee ≈ 4–8¢/point.
- **Ledger/NAV effect:** sale cash is overstated relative to a dry-matter-conserving ticket by roughly
  5.4% of gross at 18% (≈ $243 per 1,000 bu at 450¢); the inventory is fully consumed either way.
- **Evidence class:** committed-artifact (nulls) plus source-verified consumers.
- **Exact fix:** populate sorghum's `elevator_shrink_pct_per_moisture_point` and
  `elevator_drying_fee_cents_per_bu_per_point` from a registered source (or explicitly document a
  weight-settled exemption in `catalog/grain-handling.ts` and stop presenting a per-point drying
  gate). Caller-supplied rates must stay rejected.
- **Positive regression:** 18% sorghum ticket carries a `moisture_shrink` line equal to
  quantity × points × rate and `settlementCashReconciliation` passes against posted cash.
- **Negative regression:** 13% sorghum pays no shrink and no drying fee; a caller-supplied shrink rate
  is echoed as ignored and never applied.

## F3 (Medium) — The unharvested-history marker has no live producer

- **Where:** `src/farmbench/engine/field-history.ts#withPlantingHistoryQuality` (no caller),
  `#hasUnharvestedHistoryMarker`, `#unharvestedCarryoverFitnessFactor`. The only writers of new
  season rows are `#withFieldHistoryOncePerCropYear` at `src/farmbench/engine/crop-operations.ts`
  (cover termination, with a nitrogen-credit "yield"), `src/farmbench/engine/crop-completion.ts`
  (flower final cut, with a yield) and `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear`
  (harvest, with a yield); opening zone history is merged separately by
  `src/farmbench/engine/crop-zone-commit.ts#writeZones` through `#mergePriorCropHistoriesToField`.
- **Caller chain:** `#applyPlantCompletion` never writes history → no planting row without a yield →
  `#hasUnharvestedHistoryMarker` is always false → `#unharvestedCarryoverFitnessFactor` returns 1 →
  `plantingFitness` is unchanged for every successor.
- **Persisted before/after:** plant sorghum, never harvest, roll over, plant a successor: before,
  no history row and fitness 1; expected, a sorghum planting row with no `yieldPerAcre` and fitness
  0.94 (one marker) / 0.82 floor (three markers).
- **Ledger/NAV effect:** indirect only (next season's yield potential and therefore NAV).
- **Evidence class:** source-verified.
- **Exact fix:** call `withPlantingHistoryQuality(field, crop.id, completedClock.yearIndex)` from
  `#applyPlantCompletion` so the row exists at planting and harvest later updates it through
  `#withHarvestHistoryOncePerCropYear` instead of appending a duplicate.
- **Positive regression:** never-harvested sorghum then successor sorghum/wheat → `plantingFitness`
  carries 0.94 from one marker, and the marker is visible in `unharvestedHistoryMarkers`.
- **Negative regression:** a normally harvested sorghum season has one history row with a yield,
  no marker, and fitness exactly 1.

## F4 (Medium) — Sorghum is absent from the unharvested marker table

- **Where:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (only `pumpkin`,
  `dry_bean`); readers `#unharvestedHistoryMarkers`, `#unharvestedCarryoverFitnessFactor`.
- **Caller chain:** same as F3.
- **Persisted before/after:** even with F3 fixed, an unharvested sorghum stand yields no marker and a
  successor sorghum/wheat gets factor 1 instead of 0.94.
- **Ledger/NAV effect:** indirect only.
- **Evidence class:** source-verified.
- **Exact fix:** add `sorghum: 'unharvested_sorghum'` to `UNHARVESTED_HISTORY_MARKERS`.
- **Positive regression:** unharvested sorghum then sorghum/wheat successor → 0.94 and the marker is
  listed; unharvested pumpkin behaviour is unchanged.
- **Negative regression:** unharvested corn (not marked) still returns 1; harvested sorghum returns 1.

## F5 (Medium) — Sorghum is absent from the frost-hardiness table, so planting and harvest frost gates skip it

- **Where:** `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` (no sorghum entry),
  `#frostHardinessForCrop` (defaults 0 °C), `#isFrostTenderCrop`;
  `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS` (derived from the table),
  `#frostPlantingGate`; `#frostHarvestGate` (`src/farmbench/engine/weather.ts`).
- **Caller chain:** `plant_field` → `plantingFrostAssessment` → `#frostPlantingGate` returns
  `gated: false`; `harvest_field` → `#frostHarvestGate` returns `gated: false`; meanwhile
  `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` uses the 0 °C default and kills the
  stand at ≈ −2.2 °C.
- **Persisted before/after:** forecast −1 °C at May planting: before, no `FROST_RISK` and no
  failed-stand risk; expected, `FROST_RISK` with an override path and a recorded risk.
- **Ledger/NAV effect:** stand loss and lost season feed NAV; no posting change.
- **Evidence class:** source-verified.
- **Exact fix:** add an explicit sorghum entry to `FROST_CROP_HARDINESS_C` (provisional warm-season
  value with estimate/low provenance and a `PROVISIONAL_REGISTER` row) so planting, protection and
  harvest gates share one threshold. Alternatively make every frost gate use
  `frostHardinessForCrop` for all crops instead of table membership, which is a wider change.
- **Positive regression:** forecast −1 °C, plant sorghum → `FROST_RISK`; with `frostOverride` the
  order books and the risk is recorded.
- **Negative regression:** forecast +10 °C → no gate; corn/potato frost behaviour is unchanged.

## F6 (Medium) — The catalog's boot water peak has no stage-aware Ky and no irrigation stage weight

- **Where:** `src/farmbench/catalog/data/crops/sorghum.json` (`water_sensitivity_peak: "boot"`);
  `src/farmbench/engine/yield.ts#WATER_STRESS_KY.sorghum` (only `overall`), `#waterStressStageFor`
  (returns `overall` for every sorghum stage), `#kyForCropStage`;
  `src/farmbench/engine/water-rights.ts#IRRIGATION_STAGE_WEIGHTS` (no sorghum rows).
- **Caller chain:** agronomy water channel and `irrigationWindowAdvice` both resolve sorghum to the
  flat band; `waterStressKyDiagnostics` reports `kyStageFallback: false` even though it is the overall band.
- **Persisted before/after:** at boot or flowering the stand gets Ky 0.65 and irrigation weight 1,
  identical to vegetative; expected a higher weight at the declared peak if calibrated.
- **Ledger/NAV effect:** irrigation decisions are under-valued at the peak; no posting change.
- **Evidence class:** source-verified; the catalog peak is committed-artifact.
- **Exact fix:** if a calibrated boot/flowering band exists, add it to `WATER_STRESS_KY.sorghum` and map
  the stage; otherwise remove or annotate the catalog peak as display-only and add sorghum rows to
  `IRRIGATION_STAGE_WEIGHTS` from a published source.
- **Positive regression:** a boot-stage ET deficit yields a distinct Ky from the vegetative stage and
  `irrigationWindowAdvice` reports a peak stage.
- **Negative regression:** off-peak stages keep 0.65; corn's Ky and irrigation weights are unchanged.

## F7 (Medium) — Frost-escape projection mixes a temperature offset into day arithmetic with the wrong sign

- **Where:** `src/farmbench/engine/phenology.ts#frostEscapeProjectionFor`:
  `const pocket = Math.round(input.frostPocketOffsetC ?? 0); const frostDay = input.frostDay - pocket;`
  The input is a temperature offset in °C from
  `src/farmbench/engine/weather.ts#frostPocketOffsetForProfile` (negative for a cold frost pocket,
  clamped to ±3 °C), while `frostDay` is a run day (Oct 17 = run day 231). The caller is
  `src/farmbench/tools/registry/observability.ts#getFieldStatus`.
- **Caller chain:** `get_field_status` → `frostEscapeProjectionFor` → published
  `predictedMaturityDay`, `frostEscapeMarginDays`, `frostRisk`.
- **Persisted before/after:** a field with a −2 °C frost pocket gets `frostDay = 233` and a margin
  two days *larger* (less risk). Expected: a colder pocket should reduce the margin (earlier killing
  frost), and a °C offset must not be added to days at all.
- **Ledger/NAV effect:** none directly (advisory read), but the agent can be told a frost pocket is
  safer and book a late harvest on it.
- **Evidence class:** source-verified.
- **Exact fix:** drop the pocket term from the day arithmetic, or convert it to a temperature-aware
  risk (e.g., compare the projected maturity minimum temperature against `hardiness + pocket`) instead
  of shifting `frostDay`; keep the pocket offset in °C.
- **Positive regression:** two fields identical except one has `frostPocketOffsetC: -2` → the colder
  field reports a smaller or equal margin and `frostRisk` at least as often.
- **Negative regression:** `frostPocketOffsetC: 0` reproduces today's margin exactly; a warm knoll
  (+0.9) never reports more risk than the neutral field.

## F8 (Low) — No RMA crop profile for sorghum, so crop insurance cannot be enrolled

- **Where:** `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` (no sorghum);
  `src/farmbench/tools/registry/insurance.ts` unsupported-crop rejection.
- **Caller chain:** `enroll_insurance` validates the crop against `RMA_CROP_PROFILES` and returns the allowed list.
- **Persisted before/after:** before, no policy record for sorghum; expected a policy with derived APH,
  premium and final planting day if sorghum is intended to be insurable.
- **Ledger/NAV effect:** no premium expense and no indemnity for sorghum; uninsured loss stays in NAV.
- **Evidence class:** source-verified.
- **Exact fix:** add a provisional sorghum RMA profile (catalog 450¢ price, catalog-yield APH proxy,
  `finalPlantingDay: 170`) bound to `SOURCE_REGISTER`, or document the exclusion in the crop guide.
- **Positive regression:** `enroll_insurance` on sorghum succeeds with a state-derived premium and the
  72-hour claim path opens.
- **Negative regression:** an unknown crop is still rejected; a caller price premium override is ignored.

## F9 (Low) — No FSA reference price for sorghum, so PLC pays zero

- **Where:** `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS` (corn,
  soybean, winter wheat, oats); `src/farmbench/engine/programs.ts#postFsaArcPlc` reads
  `FSA_PLC_REFERENCE_CENTS[crop] ?? 0`.
- **Caller chain:** FSA election → Night `postFsaArcPlc` → PLC payment = f(reference − spot).
- **Persisted before/after:** before, a sorghum PLC election pays 0 even when spot is far below any plausible reference.
- **Ledger/NAV effect:** no government payment posts for sorghum.
- **Evidence class:** source-verified.
- **Exact fix:** add a sourced sorghum reference price, or surface in `get_programs` that sorghum is outside the calibrated program set.
- **Positive regression:** sorghum PLC pays when spot is below the reference.
- **Negative regression:** no payment above the reference; corn payment unchanged.

## F10 (Low) — `ip_sorghum` programme does not restrict crop eligibility

- **Where:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` entry `ip_sorghum`
  (no `allowedCropIds`); `#specialtyProgrammeAcceptsCrop` returns true when undefined; consumer
  `src/farmbench/tools/registry/markets-specialty.ts` delivery path.
- **Persisted before/after:** before, a non-sorghum lot under an `ip_sorghum` contract passes the crop check;
  expected a rejection like the `food_grade_dry_bean` programme (`allowedCropIds: ['dry_bean']`).
- **Ledger/NAV effect:** none observed (the approved-SKU gate still fails for non-sorghum seed chains),
  but it is a latent mis-eligibility.
- **Evidence class:** source-verified.
- **Exact fix:** add `allowedCropIds: ['sorghum']` to `ip_sorghum`.
- **Positive regression:** a corn lot with an `ip_sorghum` contract is not eligible; a sorghum lot is eligible and keeps the 40¢/bu premium.
- **Negative regression:** sorghum settlement and premium are unchanged.

## F11 (Low) — `stand.shatterPct` is persisted but settlement re-derives shatter

- **Where:** `src/farmbench/engine/phenology.ts` (writes `shatterPct`, comment says settlement consumes it),
  `src/farmbench/engine/observe-alerts.ts` (only reader),
  `src/farmbench/engine/crop-completion-harvest.ts#harvestShatterFactor` (reads moisture/daysDelayed, not `shatterPct`).
- **Persisted before/after:** stand `shatterPct` 10 at harvest; the lot's shatter loss is computed from the delay curve, not the persisted 10.
- **Ledger/NAV effect:** possible small mismatch between the alert and the lot loss, not a mint.
- **Evidence class:** source-verified.
- **Exact fix:** either fold `stand.shatterPct` into `#harvestShatterFactor` as a `max` with the moisture curve, or correct the comment and label the field observation-only.
- **Positive regression:** a stand left 30 days past maturity shows the same shatter share in the alert and the lot settlement.
- **Negative regression:** a fresh on-time harvest keeps factor 1; no double count.

## F12 (Low) — Sorghum uptake baseline targets 120 bu/ac while the catalog ceiling is 110

- **Where:** `src/farmbench/engine/nutrient-demand.ts#CROP_UPTAKE_BASELINES.sorghum`
  (`targetYield: 120`, `nitrogenKgHa: 145`) versus
  `src/farmbench/catalog/data/crops/sorghum.json` (110 bu/ac ceiling, 100 lb/ac N reference).
- **Persisted before/after:** nutrient draw is calibrated at 120 bu although a stand can never yield above 110;
  the 100 lb/ac reference can reach sufficiency at a lower rate than gross demand.
- **Ledger/NAV effect:** soil N draw and fertilizer cost differ from the catalog basis; no mint.
- **Evidence class:** source-verified; both values committed-artifact.
- **Exact fix:** reconcile the baseline target to the catalog ceiling (or publish why the uptake baseline is intentionally higher) and link the N reference to the baseline.
- **Positive regression:** a 110 bu/ac harvest exports no more than the 110-bu profile demand.
- **Negative regression:** other crops' baselines are unchanged.
