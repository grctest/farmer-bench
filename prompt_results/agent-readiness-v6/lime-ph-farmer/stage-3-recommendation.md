# Stage 3 - Recommendation (recommend_lime, VRA redirect)

Verdict: **Partially functional** - no completed-test precondition; VRA has a per-zone path only for the bare `lime` id. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `recommend_lime` (`src/farmbench/tools/registry/w3-read-tools.ts:267`) and `variable_rate_apply` (`observability-variable-rate.ts:23`) registered once. |
| Reachable | pass | Any field. |
| Executed | pass | `recommend_lime` computes per-zone t/ac from completed soil-test composites when available, else field pH; `limeRecommendationsByZone` is the math owner. |
| Effective | **partial** | `recommend_lime` does **not** require a completed soil test: it falls back to `field.soil.ph` and labels `basis: 'field soil pH (no completed soil test)'`. `variable_rate_apply` with `productId === 'lime'` now books per-zone lime work orders via `createLimeVraWorkOrders` (`observability-variable-rate.ts:128`), but `lime:<variant>` is still refused with `UNSUPPORTED_PRODUCT` and redirect `['apply_lime']` (`:154-160`); there is no single zone-plan settlement. |
| Observable / recoverable | pass | Recommendation returns the basis and `enablingTool: 'apply_lime'`; the refusal carries a redirect. |
| Settled / durable | pass | Read-only recommendation. |
| Repeatable / economical | pass | Deterministic.

## Trace

- Tools: `recommend_lime {field_id, targetPh, bufferPh?}`, `variable_rate_apply`.
- Engine: `limeRecommendationsByZone`, `limeRecommendationTonsPerAcre`, `createLimeVraWorkOrders`.
- Handler: `w3-read-tools.ts` and `observability-variable-rate.ts`.
- Persisted state: none from the recommendation; the VRA path books work orders.
- Observation/alert: recommendation payload.
- Ledger/NAV: none for the read; VRA books orders.
- Exact symbols as above.

## Notes

LP-02/LP-03 in findings-and-fixes.md.
