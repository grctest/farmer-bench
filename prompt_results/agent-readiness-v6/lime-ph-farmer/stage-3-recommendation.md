# Stage 3 — Recommendation

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/observability.ts + tools/registry/observability-variable-rate.ts#variableRateApply; schema: field_id/fieldId, required targetPh, optional bufferPh | source-verified |
| Reachable | Partially functional | * | source-verified |
| Executed | Partially functional | buildManagementZones, limeRecommendationTonsPerAcre, limeRecommendationsByZone, applyVariableRatePrescription (engine/soil-variable-rate.ts); Night caller: None (recommendation) | source-verified |
| Effective | Partially functional | Per-zone t/ac output; no completed-soil-test binding checked for caller target/buffer pH | source-verified |
| Observable and recoverable | Partially functional | Observed opportunities; source symbols: tools/registry/observability.ts + tools/registry/observability-variable-rate.ts#variableRateApply | source-verified |
| Settled and durable | Partially functional | No settlement for advisory recommendation; state/invariants: Prescription seam persisted | source-verified |
| Repeatable and economical | Partially functional | variable_rate_apply returns UNSUPPORTED_PRODUCT for lime with redirect apply_lime (observability-variable-rate.ts:110-119), so a precision-grid lime prescription cannot settle as a single VRA plan (LP-02). recommend_lime does not bind target/buffer pH to a completed soil test (LP-03). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | recommend_lime (*), variable_rate_apply (*) | source-verified |
| Exact schema (aliases / required / alternatives) | field_id/fieldId, required targetPh, optional bufferPh | source-verified |
| Registration entry (exactly one) | tools/registry/observability.ts + tools/registry/observability-variable-rate.ts#variableRateApply | source-verified |
| Availability predicate | * | source-verified |
| Handler | buildManagementZones, limeRecommendationTonsPerAcre, limeRecommendationsByZone, applyVariableRatePrescription (engine/soil-variable-rate.ts) | source-verified |
| Engine mutation | Per-zone t/ac output; no completed-soil-test binding checked for caller target/buffer pH | source-verified |
| Scheduler / Night caller | None (recommendation) | source-verified |
| Persisted state and invariants | Prescription seam persisted | source-verified |
| Observation / alert | Observed opportunities | source-verified |
| Ledger / NAV settlement | No settlement for advisory recommendation | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

variable_rate_apply returns UNSUPPORTED_PRODUCT for lime with redirect apply_lime (observability-variable-rate.ts:110-119), so a precision-grid lime prescription cannot settle as a single VRA plan (LP-02). recommend_lime does not bind target/buffer pH to a completed soil test (LP-03). source-verified.

## Findings touching this stage

- **LP-02 [Medium, OPEN]** — variable_rate_apply rejects lime while recommendations emit per-zone lime
- **LP-03 [Medium, OPEN]** — Caller-authored target/buffer pH and rates are not bound to a completed soil test

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
