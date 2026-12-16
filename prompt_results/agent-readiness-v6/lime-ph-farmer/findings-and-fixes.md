# Findings and fixes - lime-ph-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| F-LP-04 (LP-03) | Medium | Lime stock is checked at booking but never reserved, so two queued orders can commit the same tons; `recommend_lime` also runs without a completed soil test (it labels the fallback). | **source-verified**: `src/farmbench/tools/registry-work-order-lime.ts:103-116` compares `requestedTons` to summed inventory; no reservation is written and consumption happens at completion in `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`; `src/farmbench/tools/registry/w3-read-tools.ts:267-340` falls back to field pH. | Track reserved tons on lime work orders (or debit a pending reservation) and subtract reservations from `availableTons`; require a completed soil test for a paid `apply_lime` or mark the recommendation clearly advisory-only (it already is). | Positive: a second order beyond remaining unreserved tons is refused. Negative: current code accepts two orders that together exceed stock. |
| F-LP-05 (LP-01 remainder) | Low | The three-season staleness rule and `PAYBACK_BEYOND_HORIZON` disclosure are unreachable because no caller passes `staleAfterDays`. | **source-verified**: `src/farmbench/engine/soil-grading.ts#limeStaleStatus` line 442 gates on `input.staleAfterDays === LIME_STALE_DAYS`; the five callers listed in stage 6 omit it. | Either default `staleAfterDays` from a run-horizon-aware setting or have `get_field_status`/harvest settlement pass `LIME_STALE_DAYS` when the run horizon is multi-year; otherwise delete the unreachable branch. | Positive: a multi-year run reports `PAYBACK_BEYOND_HORIZON` on year 2 lime. Negative: current code never sets it. |
| LP-02 | Low (narrowed) | VRA lime is per-zone work orders, not one zone plan; `lime:<variant>` product ids are refused. | **source-verified**: `src/farmbench/tools/registry/observability-variable-rate.ts:128` calls `createLimeVraWorkOrders` for `productId === 'lime'`, while `:154-160` refuses `lime:<variant>` with `UNSUPPORTED_PRODUCT`. | Accept `lime:<variant>` through the same per-zone planner or publish the variant list it rejects. | Positive: every lime SKU settles per zone. Negative: only the bare id does. |

## Resolved items re-checked (not re-reported)

- VRA lime for the bare `lime` product now books per-zone `apply_lime` work orders (narrowing LP-02).
- `LIME_STALE_DAYS_WITHIN_HORIZON` (274) is the effective default, and a soil re-test inside the window clears the stamp (`limeStaleStatus` hasRetest branch).
