# Findings and fixes — nitrogen-MRTN steward farmer

Severity-ranked findings re-derived from current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e`. Each fix names the owning symbol and carries a proposed positive and negative regression.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening default/base (not probed) · horizon 365 days (1460 ticks). All evidence is **source-verified**; no runtime probe was run.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V29-04 | High | NEW / STILL OPEN | Required `previousCropId` is rejected by the closed validation schema; MRTN guidance is unreachable | `observe.ts#get_corn_mrtn_n_rate_band:678-700`; `registry.ts:594-631,418-433`; `tool-validation.ts:59-68`; `dispatcher.ts:1291` |
| V29-01 | Medium | STILL OPEN | Advertised nitrate-credit decay has no production caller | `nutrient-timing.ts#nitrateCreditDecay:126` (definition only) |
| V29-02 | Low | STILL OPEN (residual) | MRTN read tool does not emit the builder's final credited rate | `observe.ts:793-847`; `registry-work-orders.ts:1113` |
| V29-03 | Low | STILL OPEN | Credit-band constants are dead metadata | `nutrient-recommendations.ts:177,214` |

## V29-04 — MRTN guidance unreachable at the dispatcher boundary (High, NEW)

**Evidence class:** source-verified.

The tool entry `get_corn_mrtn_n_rate_band` (`tools/registry/observe.ts:678-852`) declares no `inputSchema`. `TOOL_REGISTRY` therefore builds a closed generated schema (`tools/registry.ts:594-600`, `fallbackInputSchema:256-269`) and a closed `validationInputSchema` (`registry.ts:601-631`, `validationSchemaFor:234-253`). `VALIDATION_ARG_KEYS` (`registry.ts:418-433`) is the union of `ALL_TOOL_ARG_KEYS`, `TOOL_ARG_KEYS_BY_NAME` values and required-arg groups. Neither `previousCropId` nor `previous_crop` occurs anywhere in `input-schema-fallbacks.ts` or `registry.ts` (direct string scan), so `additionalProperties:false` rejects the call. `validateToolArgs` (`runner/tool-validation.ts:59-68`) uses that schema and the dispatcher calls it at `dispatcher.ts:1291`; a rejected call never reaches the handler. A call that omits the arg reaches the handler but fails the `previousCropId === ''` guard (`observe.ts:691-700`). The guidance stage therefore has no successful public path; this is a persona core-loop blocker, not a documentation nit.

**Fix:** Declare `inputSchema: schemaWithExtraArgs('get_corn_mrtn_n_rate_band', 'observe', { previousCropId: { type: 'string' }, previous_crop: { type: 'string' }, field_id: { type: 'string' }, fieldId: { type: 'string' } })` in `observe.ts`, or add the two keys to `COMMON_TOOL_ARG_KEYS` in `input-schema-fallbacks.ts:704`.

**Positive regression:** `get_corn_mrtn_n_rate_band` with `previousCropId:'soybean'` returns a band with `minimumRateLbNPerAcre`/`maximumRateLbNPerAcre` and `code:'OK'`.

**Negative regression:** `previousCropId:'alfa'` returns `UNSUPPORTED`; an unknown `field_id` returns `VALIDATION_ERROR` without state change.

## V29-01 — `nitrateCreditDecay` has no production caller (Medium, STILL OPEN)

**Evidence class:** source-verified.

Whole-tree search finds `nitrateCreditDecay` only at `engine/nutrient-timing.ts:126`. `wetSpringRetentionFromHistory` and `soilTestNitrateCredit` are live, but no path invokes decay on the persisted soil-test date, so the advertised decay mechanic cannot change any credited rate.

**Fix:** Call `nitrateCreditDecay` from `authoritativeCreditedNRecommendation` (`nutrient-recommendations.ts`) using the persisted test timestamp and `state.clock`, or delete the helper and its prose claim.

**Positive regression:** Two otherwise identical fields with nitrate tests 30 days apart produce different credited rates (older credit smaller).

**Negative regression:** A grep finds a production caller of `nitrateCreditDecay` outside `nutrient-timing.ts`.

## V29-02 — Read tool omits the builder's final credited rate (Low, STILL OPEN residual)

**Evidence class:** source-verified.

`observe.ts:701-847` now computes `adjustedMinimumRateLbNPerAcre`/`adjustedMaximumRateLbNPerAcre` by subtracting the latest valid nitrate credit, and returns `nitrateCredit`, `nitrogenCredits`, `adjustmentsApplied`, `limitation`, `appliedToBand:false`, `evidenceStatus:'provisional'`. The work-order builder uses `authoritativeCreditedNRecommendation` (`registry-work-orders.ts:1104-1113`) which nets alfalfa, manure, OM, nitrate and rye immobilization. The read payload still lacks the builder's exact `rateLbNPerAcre`/`creditKinds`, so an agent cannot read back the rate it will post.

**Fix:** Include `rateLbNPerAcre`, `appliedCreditLbNPerAcre` and `creditKinds` in the read payload, or alias the whole payload `provisionalBandOnly` and keep the current disclosure.

**Positive regression:** Corn-after-soybean with recorded credits: tool output and builder rate agree or are explicitly labelled provisional.

**Negative regression:** Feeding the tool's band directly into `fertilise_field` must not post a rate above the builder's credited recommendation.

## V29-03 — Dead credit-band constants (Low, STILL OPEN)

**Evidence class:** source-verified.

`SOYBEAN_NITROGEN_CREDIT_BAND` (`nutrient-recommendations.ts:177`) and `ALFALFA_NITROGEN_CREDIT_BANDS` (`:214`) have no callers; live paths use point constants via `rotationNitrogenCredits`/`cornNitrogenRecommendation`.

**Fix:** Consume the bands in `cornNitrogenRecommendation` to bound the point credits, or delete them and update prose.

**Positive regression:** A band lookup and the credited-rate breakdown agree on the applicable credit range.

**Negative regression:** An out-of-band alfalfa stand quality is clamped to the published band.
