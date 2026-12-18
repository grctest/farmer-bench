# Findings and fixes — soybean

Severity per the shared consequence contract: **Critical** = value minted or state unrecoverably wrong on the main path; **High** = major economic loss or a bypass of a settlement gate; **Medium** = bounded mispricing or a state gap that changes a documented outcome; **Low** = observability, dead helper or documentation mismatch. Findings are ranked: F2 (High), F1 (Medium), then the Low items. Every finding is source-verified unless stated otherwise; none is runtime-probed (no probe was authorized).

## Resolved since prior audit

Prior soybean reports are **historical** only. Each old finding is reconciled here against current source.

| Prior finding | Status now | Implementing symbol / reason |
|---|---|---|
| Prior F1 (High): unharvested soybean writes no carry-over marker | **Still open**, re-graded Medium and sharpened | The marker table still lacks soybean (`field-history.ts#UNHARVESTED_HISTORY_MARKERS`), and the marker can never fire for any crop because annual field-history rows are only written at harvest or cover termination. Tracked as F1 below. |
| Prior F2 (Medium): pollination `light` and only consumed through the bee path | **Partially resolved** | `observe-alerts.ts#fieldDecisionProjection` now publishes a `pollination` block with `factor`, `shortfallPct`, `requiredHivesPerAcre`, `bloomSprayHiveRisk` and `enablingTool` `manage_bees`/`spray_field`; it is folded into `FieldObservation` (`observe.ts` line ~4413). The standalone `AlertObservation` part remains open (Low). |
| Prior F3 (Low): shatter/EMC rules are calibrated constants outside the catalog | **Resolved, no defect** | `CALIBRATED_DRYDOWN.soybean` is registered provenance for the drydown/EMC/shatter family (`catalog/source-register.ts`, `mature-soybean-moisture-model`, `soybean-field-drydown-pct-per-day`), and its typical harvest band mirrors `grain-handling.json` (13–18%). No drift between the two authorities was found. |

---

## F2 (High) — Identity-preserved soybean premium is not gated by the lot's quality, so a `sample`/wet/mycotoxin lot can still be paid the IP/high-oleic premium

**Where.**
- `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` (line 1190) reads only identity documents (`approvedSku`, `isolation`, `cleanout`, `offType`, `refuge`, `audit`).
- `#SPECIALTY_PROGRAMME_TERMS` rows `ip_soybean` (695) and `high_oleic_soybean` (745): the high-oleic obligations include "quality test at delivery" and "store segregated", but no document or gate encodes quality.
- `src/farmbench/engine/crop-quality.ts#cropQualityRefusal` (2309) has branches only for `dry_bean` and `barley`.
- `src/farmbench/tools/registry/markets-specialty.ts` `settle_specialty_contract` (line 807): `passedSpec = usesPersistedGates && gates?.allMet === true`, then `identityPreservedSettlementCents({ ..., ipPremiumCentsPerBu, passedSpec })` (around 1200–1400) adds the premium on top of the grade-discounted commodity price.

**Caller chain.** `harvest_field` stamps `programmeId` on the lot (`harvestToInventory`) → `settle_specialty_contract` → `assertLotSaleable` (blocks only moisture above the 18% severe gate) → `specialtyIdentityGates` → `settledLotPriceCents` (grade discount applies) → `identityPreservedSettlementCents` (premium added when `passedSpec`) → cash posting.

**Persisted before/after.** Before: `ip_soybean` lot, grade `US No. 1`, moisture 13%, all documents filed → commodity price + 50¢/bu. After: the same lot stored warm/wet until grade `sample`, mycotoxin index ≥ 50, moisture 17% → the same gates still pass → commodity price × (1 − sample haircut) + the same 50¢/bu premium.

**Ledger/NAV effect.** Cash receives `quantityBu × commodity + ipPremiumCents(bu, 50)`; the premium is unchanged by the quality loss. For a 3,000 bu lot that is 150,000¢ of premium paid on a spoilt lot.

**Exact fix.** Persist the settlement quality evidence (moisture, grade, mycotoxin index, storage-loss share) into `SpecialtyIdentityRecord` at `sample_lot`/settlement and make `specialtyIdentityGates` fail `allMet` when `effectiveGradeForLot(lot) === 'sample'`, moisture exceeds the crop's `elevator_drying_gate_pct`, or the mycotoxin index reaches `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`; on failure `settle_specialty_contract` should pay `failedLotPriceCents(commodity)` (or refuse with `IDENTITY_GATES_FAILED` and `enablingTool: 'manage_storage'`, action `dry_batch`) instead of the premium. Alternatively add a `quality_record` document to the two soybean programme rows and enforce it like the malting-barley spec.

**Positive regression.** Clean, dry (`≤ 13%`) `ip_soybean` lot with SKU/isolation/cleanout/off-type/audit evidence → `settle_specialty_contract` pays exactly `quantity × commodity + min(500, 50) × quantity`; ledger cash increases by that amount once.

**Negative regression.** Same lot after bin heating to `sample` grade or 17% moisture → no IP premium: either `IDENTITY_GATES_FAILED` with zero settlement or `quantity × failedLotPriceCents(commodity)`; cash never exceeds the commodity amount; a second attempt returns `ALREADY_SETTLED`.

**Evidence class.** source-verified.

---

## F1 (Medium) — The unharvested-stand carry-over marker has no producer, and soybean has no marker at all

**Where.**
- `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (line 689: only `pumpkin`, `dry_bean`), `#hasUnharvestedHistoryMarker` (706), `#unharvestedHistoryMarkers` (720), `#unharvestedCarryoverFitnessFactor` (745).
- `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear` (384–397) and `src/farmbench/engine/crop-operations.ts` cover termination are the only annual history writers; `src/farmbench/engine/field-history.ts#withPlantingHistoryQuality` (663) has **no caller**.
- `src/farmbench/engine/observe-alerts.ts` line 1176 (marker → crop ternary hardcodes pumpkin/dry_bean).
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` SB-01 credit predicate (lines 837–858).

**Caller chain.** `plant_field` → `applyPlantCompletion` (writes the stand, writes no history) → day-365 rollover `clock.ts#advancePhase` (writes no history) → next season `applyPlantCompletion` reads `unharvestedCarryoverFitnessFactor(field.fieldHistory, crop.id, yearIndex)` (always 1 when no row exists). A stand cleared without harvest (`terminate_crop` on a failed stand, or a stale `replantRecommended` overwrite at `crop-completion.ts:797`) leaves no row, so the later SB-01 check `field.fieldHistory?.at(-1)?.cropId !== 'soybean'` cannot see it.

**Persisted before/after.** Before: a failed/abandoned soybean stand and a `fieldHistory` without a soybean row for that year. After termination/replant: `fieldHistory` unchanged; the marker list is `[]`; `unharvestedCarryoverFitnessFactor` is 1; a later harvested soybean can receive `legumeCreditLbAc = 40` (44.834 kg/ha, half nitrate/half ammonium) because no prior soybean row exists.

**Ledger/NAV effect.** No ledger entry (the credit is a soil-state write). Soil nitrogen can rise 44.834 kg/ha where a recorded prior soybean would have refused the credit; that feeds the soil-nutrient NAV bucket and the successor's uptake.

**Exact fix.** (1) When a stand is cleared without a harvest (`terminate_crop` completion in `crop-operations.ts#applyCropWorkOrderCompletion`, the `replantRecommended` overwrite in `crop-completion.ts#applyPlantCompletion`, and the day-365 rollover for any annual stand still present), append `withFieldHistory(field, stand.cropId, yearIndex)` with no `yieldPerAcre` before removing the stand. (2) Add `soybean: 'unharvested_soybean'` to `UNHARVESTED_HISTORY_MARKERS`. (3) Replace the ternary in `observe-alerts.ts` with a table-derived crop id. (4) Extend the SB-01 predicate to refuse when `hasUnharvestedHistoryMarker(history, 'soybean', yearIndex)` or `yearsSinceHistoryCrop(history, 'soybean', yearIndex) <= 1` rather than only `.at(-1)`.

**Positive regression.** Plant soybean year 0, harvest it, plant soybean year 1 and harvest: `legumeCreditLbAc === 0` and the second crop's rotation factor includes the consecutive-crop penalty. Assert `field.soil.nitrateNitrogenKgHa + ammoniumNitrogenKgHa` equals the pre-harvest sum (no credit).

**Negative regression.** Plant soybean year 0, let the stand fail, clear it in year 1, plant and harvest soybean year 1: `legumeCreditLbAc === 0`, `fieldHistory` contains a yield-less soybean row for year 0, `unharvestedHistoryMarkers(...)` returns `['unharvested_soybean']`, an unharvested alert names `soybean` with a resolving enabling tool, and a soybean successor's `unharvestedCarryoverFitnessFactor` is `< 1`.

**Evidence class.** source-verified.

---

## F3 (Low) — The +2% legume-predecessor quality credit is applied to soybean after soybean

**Where.** `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (the `rotationQualityCreditEligibleSuccessor(cropId) && (last === 'soybean' || ...)` branch, line ~668) and `src/farmbench/engine/field-history.ts#legumePredecessorQualityCredit` (line 72).

**Caller chain.** `agronomy.ts` daily `managementQuality` (line ~2038) and `spatial/grid-tick.ts` line ~982 call `refinedRotationQualityFactor`; `plantingRotationQuality` (called at `registry-work-order-planting.ts:1537`, `:2112`) calls the planting helper.

**Persisted before/after.** With history `[... , soybean]` and current crop `soybean`, the factor includes `× 1.02` on top of the consecutive-crop penalty `× 0.97`; after the fix it is exactly the non-legume product.

**Ledger/NAV effect.** ~2% quality on yield, hence lot quantity and NAV.

**Exact fix.** Require `last !== cropId` in both credit branches (a legume is not its own predecessor), mirroring the explicit non-stacking rule in `crop-completion-harvest.ts` SB-01.

**Positive regression.** Corn after soybean still receives `× 1.02` (assert the factor with a `[soybean]` history is 1.02× the same history without the credit).

**Negative regression.** Soybean after soybean must not receive it: assert `refinedRotationQualityFactor([soybean], 'soybean')` equals `0.97 × (1 − 0.08 × rotationPathogenPressure([soybean], 'soybean'))` with no 1.02 term.

**Evidence class.** source-verified.

---

## F4 (Low) — Persisted standing shatter is alerted but never settled

**Where.** `src/farmbench/engine/phenology.ts` line 811 writes `shatterPct` (comment claims "Settlement consumes the persisted value"); `src/farmbench/engine/observe-alerts.ts` line 1383 reads it for the standing-shatter alert; `grep` finds no settlement reader.

**Caller chain.** Night `advanceCropStandTick` → `stand.shatterPct` → alert; `crop-completion-harvest.ts#harvestShatterFactor` recomputes soybean shatter from moisture only.

**Persisted before/after.** The stand carries `shatterPct` (say 12%), while the harvested lot prices shatter from moisture (possibly 0 if moisture is ≥ 11%). The alert and the lot disagree.

**Ledger/NAV effect.** None from `shatterPct` itself; the lot settles from the calibrated curve.

**Exact fix.** Either consume it: in `harvestShatterFactor` take `Math.min(calibratedFactor, 1 − (stand.shatterPct ?? 0)/100)` (so standing loss is a floor, never a second additive multiplier), or correct the phenology comment and mark the alert `advisoryOnly` with the settlement path named.

**Positive regression.** A mature soybean left standing 20 days → alert fires and the harvested lot's shatter loss is at least the persisted share.

**Negative regression.** A freshly mature high-moisture soybean → no shatter alert and no shatter loss beyond the calibrated moisture curve.

**Evidence class.** source-verified.

---

## F5 (Low) — The soybean harvest window is not observable before the harvest call

**Where.** `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` publishes planting deadlines only; `registry-work-order-harvest.ts#outsideCatalogWindowWarning` is returned only when a harvest is already booked.

**Caller chain.** `get_observation`/deadlines → no harvest-window row; `harvest_field` → warning.

**Persisted before/after.** None; a mature standing soybean has no deadline row on Nov 15 and no alert after it.

**Ledger/NAV effect.** Indirect: late harvest raises delay loss.

**Exact fix.** Add a `harvest_window` `DeadlineObservation` for mature stands (due at the catalog harvest end, `enablingTool: 'harvest_field'`) and/or a medium alert when `clock.day` passes the window end with a stand still present, citing `get_replant_advice` when replant is still possible.

**Positive regression.** Mature soybean before Nov 15 → one deadline row naming `harvest_field`.

**Negative regression.** No stand (or a harvested field) → no harvest-window row.

**Evidence class.** source-verified.

---

## F6 (Low) — Comparison legume-credit constants have no live caller

**Where.** `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC` (alfalfa 60, dry_bean 15, cover_mix 30). Only the soybean branch is consumed (`crop-completion-harvest.ts:841`, `crop-zone-commit.ts:644`); alfalfa termination banks a biomass-scaled cover credit through `coverCropNitrogenCredit`, and dry bean banks nothing.

**Caller chain.** `legumeNCreditForCrop` is called only from the two soybean branches.

**Persisted before/after.** None today; the constants are inert. A reader could wrongly believe alfalfa leaves a 60 lb/ac credit.

**Ledger/NAV effect.** None today; a misleading comparison row.

**Exact fix.** Either consume the table at the alfalfa termination path (instead of, or as a floor under, the biomass credit) or remove the non-soybean rows and document that only soybean banks a rotation credit.

**Positive regression.** Soybean harvest still banks exactly 40 lb/ac.

**Negative regression.** Terminating alfalfa must not bank both the biomass credit and a second 60 lb/ac credit (assert one credit posting).

**Evidence class.** source-verified.

---

## F7 (Low) — The mint-time grain cleanout gate is never supplied by the harvest caller

**Where.** `src/farmbench/engine/harvest.ts#grainPathCleanoutMetFor` (line 779) has no caller; `harvestToInventory` (line ~896) says it clears the programme claim only when `grainPathCleanoutMet === false`, but no caller supplies the field.

**Caller chain.** `applyHarvestCompletion` → `harvestToInventory`; `sample_lot`/settlement later checks cleanout from machine/bin records, so the sale gate still catches a short cleanout.

**Persisted before/after.** A programme-labelled lot is minted even when the cleanout evidence is short; only the later identity gate fails.

**Ledger/NAV effect.** None directly; defense in depth.

**Exact fix.** Pass `grainPathCleanoutMet: grainPathCleanoutMetFor(...)` and `grainPathCleanoutHoursLogged` from `applyHarvestCompletion` when the field carries a programme identity.

**Positive regression.** Programme harvest with met cleanout → `programmeId` retained on the lot.

**Negative regression.** Programme harvest with short cleanout → lot mints without `programmeId` (settles conventional), and settlement cannot pay the IP premium.

**Evidence class.** source-verified.
