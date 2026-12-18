# Stage 3 — Recommendation

Persona action: call `recommend_lime` (`*`) with `field_id`/`fieldId` and required `targetPh`, optional `bufferPh`; compare its per-zone t/ac output with the precision-grid prescription. `variable_rate_apply` is checked here for its lime result line/redirect (it does not settle a lime prescription).

Evidence basis: source-only; seed not probed; `realism_v1`; canonical opening; 365-day horizon. All claims **source-verified** unless stated.

## Evidence matrix

| Item | Source symbol | Schema / registration | Predicate | Class | Gate |
| --- | --- | --- | --- | --- | --- |
| `recommend_lime` | `src/farmbench/tools/registry/w3-read-tools.ts#recommendLimeTool` / `#w3ReadToolEntries` | order 1.98, domain `observe`, action `recommend_lime`, phase `*`, `readOnly: true`; spread into `observabilityToolEntries` | field defaults to `fields[0]`; `targetPh` finite > 0 required by handler; optional `bufferPh`; no `target_ph` alias | source-verified | pass (LP-09 schema) |
| Recommendation curve | `src/farmbench/engine/soil-variable-rate.ts#limeRecommendationTonsPerAcre` | `gap = targetPh - ph`, `buffer = clamp(bufferPh ?? 6.8 / 8)`, returns `round(gap*(1+buffer)*2, 2)`; `ph >= target` → 0 | caller-trusted `targetPh`/`bufferPh` on this *advisory* tool | source-verified | pass |
| Per-zone rows | `#limeRecommendationsByZone`, `w3-read-tools.ts#recommendLimeTool` | composites of result-available tests → `ManagementZone[]`, else a single field-pH fallback row | `basis` = `'completed soil-test composites'` or `'field soil pH (no completed soil test)'` | source-verified | pass; LP-03 |
| `variable_rate_apply` | `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply` | order 16.6, domain `field_work`, action `variable_rate`, phase `M/A/E` | `zoneRates[]` 1..25; unknown zone → `OBS_ERRORS.zoneNotFound` | source-verified | pass |
| Lime result lines | `observability-variable-rate.ts` 114–162; `registry-work-order-lime.ts#createLimeVraWorkOrders` | exact `lime` → per-zone priced work orders from zone pH; `lime:*` → `UNSUPPORTED_PRODUCT` + `redirect: ['apply_lime']`; duplicate lime zone in one batch → `DUPLICATE_ZONE` | see LP-02 | source-verified | partial |
| Precision-grid prescription | `field-work-advisory.ts#precisionGridPrescription` → `soil-variable-rate.ts#buildVariableRatePersistence` | writes `RX-LIME-<zone>` prescriptions with `unit: 't/ac'` when `limeTargetPh` is supplied; **this caller does not supply `limeTargetPh`** | no lime prescription is created by the actual grid-test path | source-verified | LP-02 |
| Enabling hints | `observe-alerts.ts#fieldDecisionProjection` limeAdvice | `enablingTool: 'apply_lime'`, `settlementInput: false`, target `LIME_NEUTRAL_PH` | advisory only | source-verified | pass |

## Complete trace (stage 3)

- **Exposed.** `recommend_lime` is a single read-only entry in `w3ReadToolEntries` spread into observability; `variable_rate_apply` is a single `field_work` entry. No placeholder/shadow registration. `recommend_lime` provider keys: `field_id`/`fieldId` from the common vocabulary, `targetPh`/`bufferPh` via `V4_HANDLER_ARG_KEYS` → `V3_HANDLER_ARG_KEYS` → `COMMON_TOOL_ARG_KEYS` in `input-schema-fallbacks.ts`.
- **Reachable.** No domain, cash, inventory or certification gate on the read. `variable_rate_apply` is mutually exclusive with Night (phase `M/A/E`). `recommend_lime` will happily recommend from `field.soil.ph` when no completed test exists — the "test before you amend" discipline is not enforced (LP-03).
- **Executed.** Handler filters `field.soilTests` by `soilTestResultAvailable`, maps each composite's noisy `analytes.ph` to a `ManagementZone`, and calls `limeRecommendationsByZone`. It returns `zones`, `totalTons`, `targetPh`, `bufferPh`, `basis` and `enablingTool: 'apply_lime'`. No state mutation; the response is advisory.
- **Effective (as advice).** The curve is the same pure helper the VRA work-order builder uses (`#limeRecommendationTonsPerAcre`), so per-zone t/ac from `recommend_lime` and from `createLimeVraWorkOrders` derive from the same function — but on different pH inputs: `recommend_lime` uses composite pH from a completed test, whereas VRA uses `managementZones[].ph` written by the grid test. Because `precisionGridPrescription` persists those zones from the same composites, the two agree when a grid test is completed; for a standard test, `recommend_lime` produces composite rows while VRA falls back to `field.soil.ph`.
- **Observable / recoverable.** Missing/unknown field → `UNKNOWN_ID`; invalid `targetPh` → `VALIDATION_ERROR` with `field: 'targetPh'`. `variable_rate_apply` reports per-zone `ok/code` rows plus `summary`, `DUPLICATE_ZONE`, `UNSUPPORTED_PRODUCT` and an explicit `redirect: ['apply_lime']`.
- **Settled / durable.** No cash/ledger/NAV effect: `recommend_lime` is `readOnly`, `variable_rate_apply` only mutates prescription/zone seams for non-lime products. Lime entries create work orders whose settlement is in stage 4.
- **Repeatable / economical.** Read is free and repeatable. Caller-trusted `targetPh`/`bufferPh` can inflate a recommendation (advisory only, no settlement), so no money can be minted here.

## Findings touching this stage

- LP-02 (Medium): exact `lime` in `variable_rate_apply` does **not** settle the recommended prescription as one zone plan. It calls `createLimeVraWorkOrders`, which re-derives per-zone rates from `managementZones[].ph` and creates separate priced `apply_lime` work orders; `lime:*` returns `UNSUPPORTED_PRODUCT`. Meanwhile the only `RX-LIME-*` prescription builder (`buildVariableRatePersistence`) is never invoked with `limeTargetPh` by the real grid-test caller, so no persisted lime prescription exists for the tool to match.
- LP-03 (Medium): no completed-soil-test precondition on either `recommend_lime` (field-pH fallback) or `apply_lime`.
- LP-09 (Low): `recommend_lime` handler requires `targetPh` but the tool is absent from `REQUIRED_TOOL_ARGS` in `tools/registry.ts`, so the provider-facing schema does not declare it required; an empty native call reaches the handler and returns `VALIDATION_ERROR` rather than failing schema validation with a named path.
- LP-06 (High, economic): at the canonical opening `recommend_lime` with any sensible target (6.8) returns a positive t/ac recommendation for pH 6.5, but `phQualityFactor(6.5)` is already 1 — the recommendation pays nothing.

**Stage verdict: Partially functional.**
