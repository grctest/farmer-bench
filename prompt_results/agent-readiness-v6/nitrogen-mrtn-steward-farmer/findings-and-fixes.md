# Findings and fixes — nitrogen mrtn steward farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### V29-04 — High — MRTN guidance unreachable at the dispatcher boundary

**Finding (source-verified).** The tool entry `get_corn_mrtn_n_rate_band` (`tools/registry/observe.ts:678-852`) declares no `inputSchema`, so `TOOL_REGISTRY` builds a closed generated schema with `additionalProperties:false` (`registry.ts:594-631`). Neither `previousCropId` nor `previous_crop` appears in `input-schema-fallbacks.ts` or `registry.ts`, so `validateToolArgs` (`runner/tool-validation.ts:59-68`, called at `dispatcher.ts:1291`) rejects the call before the handler; a call omitting the arg fails the `previousCropId === ''` guard. The guidance stage has no successful public path.

**Fix.** Declare `inputSchema: schemaWithExtraArgs('get_corn_mrtn_n_rate_band', 'observe', { previousCropId: { type: 'string' }, previous_crop: { type: 'string' }, field_id: { type: 'string' }, fieldId: { type: 'string' } })` in `observe.ts`, or add the two keys to `COMMON_TOOL_ARG_KEYS` in `input-schema-fallbacks.ts:704`.

**Positive regression scenario (proposed).** get_corn_mrtn_n_rate_band with previousCropId:'soybean' returns a band with minimumRateLbNPerAcre/maximumRateLbNPerAcre and code:'OK'.

**Negative regression scenario (proposed).** previousCropId:'alfa' returns UNSUPPORTED; an unknown field_id returns VALIDATION_ERROR without state change.

### V29-01 — Medium — `nitrateCreditDecay` has no production caller

**Finding (source-verified).** Whole-tree search finds `nitrateCreditDecay` only at `engine/nutrient-timing.ts:126` (definition only). `wetSpringRetentionFromHistory` and `soilTestNitrateCredit` are live, but no path invokes decay on the persisted soil-test date, so the advertised decay cannot change any credited rate.

**Fix.** Call `nitrateCreditDecay` from `authoritativeCreditedNRecommendation` (`nutrient-recommendations.ts`) using the persisted test timestamp and `state.clock`, or delete the helper and its prose claim.

**Positive regression scenario (proposed).** Two otherwise identical fields with nitrate tests 30 days apart produce different credited rates (older credit smaller).

**Negative regression scenario (proposed).** A grep finds a production caller of nitrateCreditDecay outside nutrient-timing.ts.

### V29-02 — Low — Read tool omits the builder's final credited rate

**Finding (source-verified).** `observe.ts:701-847` computes adjusted bands by subtracting the latest nitrate credit and returns `nitrateCredit`, `nitrogenCredits`, `adjustmentsApplied`, `limitation`, `appliedToBand:false`, `evidenceStatus:'provisional'`. The work-order builder uses `authoritativeCreditedNRecommendation` (`registry-work-orders.ts:1104-1113`) which nets alfalfa, manure, OM, nitrate and rye immobilization; the read payload still lacks the builder's exact `rateLbNPerAcre`/`creditKinds`.

**Fix.** Include `rateLbNPerAcre`, `appliedCreditLbNPerAcre` and `creditKinds` in the read payload, or alias the whole payload `provisionalBandOnly` and keep the current disclosure.

**Positive regression scenario (proposed).** Corn-after-soybean with recorded credits: tool output and builder rate agree or are explicitly labelled provisional.

**Negative regression scenario (proposed).** Feeding the tool's band directly into fertilise_field must not post a rate above the builder's credited recommendation.

### V29-03 — Low — Dead credit-band constants

**Finding (source-verified).** `SOYBEAN_NITROGEN_CREDIT_BAND` (`nutrient-recommendations.ts:177`) and `ALFALFA_NITROGEN_CREDIT_BANDS` (`:214`) have no callers; live paths use point constants via `rotationNitrogenCredits`/`cornNitrogenRecommendation`.

**Fix.** Consume the bands in `cornNitrogenRecommendation` to bound the point credits, or delete them and update prose.

**Positive regression scenario (proposed).** A band lookup and the credited-rate breakdown agree on the applicable credit range.

**Negative regression scenario (proposed).** An out-of-band alfalfa stand quality is clamped to the published band.

## Resolved since the prior audit

No previously-open finding was fully closed in this remediation window; partial improvements are noted on the still-open findings above.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/soil.ts#runoffForField`. Changed files: `src/farmbench/engine/fertilizer.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/tools/registry/observability.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
