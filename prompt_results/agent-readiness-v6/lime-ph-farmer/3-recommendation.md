# 58 Stage 3 — Recommendation (`recommend_lime`, `variable_rate_apply`)

Gate verdict: **Partial** (source-verified). LP-02/LP-03 still open.

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `recommend_lime` `fieldId/field_id` (defaults field[0] if omitted!), required finite `targetPh`, optional `bufferPh`; no declared schema → fallback generated | `w3ReadToolEntries` order 1.98, phase `*`, readOnly | filters `soilTestResultAvailable`, else field-pH fallback with disclosed `basis` | none | none (read) | none | per-zone `tonsPerAcre`, `totalTons`, `enablingTool: apply_lime` | none | `tools/registry/w3-read-tools.ts#recommendLimeTool`; `engine/soil-variable-rate.ts#limeRecommendationTonsPerAcre,#limeRecommendationsByZone` | source-verified | Partial |
| `variable_rate_apply` `zoneRates[]/zone_rates/items` (≤25) | `variableRateApply` order 16.6, `M/A/E` | lime lines → `UNSUPPORTED_PRODUCT` + `redirect:[apply_lime]`, no state change for those lines | non-lime lines only | none | prescriptions/logs (non-lime) | per-line results+summary | none posted | `tools/registry/observability-variable-rate.ts#variableRateApply:110-122` | source-verified | Fail for lime |

Findings: LP-03 (Medium) — recommendation silently falls back to field pH when no completed test exists (basis string discloses it, but no precondition/refusal; empty `fieldId` even defaults to first field). LP-02 (Medium) — VRA cannot settle a lime zone plan in one call; `createLimeVraWorkOrders` (`tools/registry-work-order-lime.ts:244`) is exported with **zero callers** (grep-verified), so the intended per-zone fan-out is dead code and the agent must hand-issue per-zone `apply_lime` orders.
