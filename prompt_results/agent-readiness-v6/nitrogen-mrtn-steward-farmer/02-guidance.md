# Stage 2 - Guidance (MRTN and soybean guidance)

**Evidence basis:** rulesetId `realism_v1`; opening scenario `standard` (opening seed `''`); horizon 365 days / 1,460 ticks; run seed not fixed (source-only audit, no dispatcher probe).

**Verdict:** Partially functional.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `get_corn_mrtn_n_rate_band` (`src/farmbench/tools/registry/observe.ts:690`, action `get_nutrient_advice`, phase `'*'`) and `get_soybean_nitrogen_guidance` (`observe.ts:1570`, phase `'*'`). One entry each; `TOOL_BY_NAME` forbids duplicates. Hand-written MRTN schema declares `previousCropId`/`previous_crop`/`fieldId`/`field_id`. | source-verified |
| Reachable | `observe` domain, no prerequisite, phase `'*'`. `previousCropId` is required by the handler (empty -> `VALIDATION_ERROR`), not by the schema. | source-verified |
| Executed | Readout: `cornMRTNNitrogenBand` -> `authoritativeCreditedNRecommendation` in the handler. Soybean: constant `soybeanNitrogenGuidance()`. | source-verified |
| Effective | Corn-after-soybean 135-160 (MRTN 148), corn-after-corn 185-218 (MRTN 202), alfalfa reuses the soybean rate leg with `previousCropId: 'alfalfa'`. Soybean embedded credit is reported, never re-subtracted (`cornNitrogenRecommendation`). | source-verified |
| Observable | Returns base and adjusted min/max, `rateLbNPerAcre`, `creditedRecommendation`, `creditKinds`, `adjustmentsApplied`, nitrate-credit provenance and a limitation string. | source-verified |
| Settled | Read-only, no state or ledger mutation. | source-verified |
| Repeatable | Pure function of state plus caller previous crop. | source-verified |

## Trace

- `src/farmbench/engine/nutrient-recommendations.ts#cornMRTNNitrogenBand` - `CORN_MRTN_BANDS`; alfalfa is folded into the soybean leg.
- `src/farmbench/engine/nutrient-recommendations.ts#soybeanNitrogenGuidance` - returns a constant (`no_routine_n`, `routineNitrogenRateLbNPerAcre: null`); it takes no field or state input.
- `src/farmbench/engine/nutrient-recommendations.ts#cornNitrogenRecommendation` - credit assembly (`rotationNitrogenCredits`, `legumeNitrogenCreditLbAc`, `organicMatterNitrogenCreditLbAc`, `soilNitrateLbNPerAcre`, `manureLbNPerAcre`), embedded soybean credit, rye immobilization, optional `fallPlan`/`rescue`/`priceCheck`/`pkLime`.
- `src/farmbench/engine/nutrient-recommendations.ts#authoritativeCreditedNRecommendation` - the shared rate authority claimed by both the readout and the work-order builder.
- Readout handler: `src/farmbench/tools/registry/observe.ts:702-884` - field lookup, latest completed soil test, `soilTestNitrateCredit(test, clock, field.cropStand !== undefined)`, recorded manure credit, band adjustment.
- Builder: `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` lines 1603-1667 - `lastCropId` from `field.fieldHistory`, `soilTestNitrateCredit(..., false)` then `nitrateCreditDecay`, recommendation computed only when a corn stand already exists.
- Dead constants: `#SOYBEAN_NITROGEN_CREDIT_BAND` and `#ALFALFA_NITROGEN_CREDIT_BANDS` are referenced only by `tests/unit/engine/nutrient-credits-quality.test.ts`, never by production code.

## Findings

- **N29-R2 (High):** the builder's MRTN branch requires an existing corn stand *and* a supported prior crop in `fieldHistory`. The canonical opening has one field, no history, and one crop per year, so the engine-side MRTN recommendation never runs in a 365-day run; only the readout with a caller-invented `previousCropId` is reachable. See `findings-and-fixes.md`.
- **V29-04 (Medium):** the readout is growing-stand-aware while the builder always decays the nitrate credit; on an unplanted field the two disagree.
- **N29-M1 (Medium):** the published soybean/alfalfa credit-band constants are production-dead.
- **N29-L4 (Low):** the recommendation starts from the band midpoint (147.5 / 201.5) while `mrtnRateLbNPerAcre` publishes 148 / 202.
- **N29-L5 (Low):** `adjustmentsApplied` omits the embedded soybean residue credit that `nitrogenCredits.residueOneTimeLbNPerAcre` includes.
- **N29-L7 (Low):** alfalfa is reported with the soybean evidence-status id.
