# Stage 5 — Alternatives (IPM scout farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`release_beneficials`, `start_work_order operation=weed tool=weeder|hoe` plus activation: target-pest matching, persistence/expiry, spray disruption, crop/tool eligibility, labour/fuel/wear costs, real seedbank effects.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Beneficial release and weed work-order entries registered once. | source-verified |
| Reachable | Tool/attachment and crop-stage eligibility enforced at booking/activation. | source-verified |
| Executed | `releaseBeneficials:119` persists beneficials; `applyFieldOperationCompletion:1208` settles weed passes. | source-verified |
| Effective | `beneficialSuppression:345` affects pest pressure; `weedCompletionCharges:411` prices passes. | source-verified |
| Observable/recoverable | Field status discloses beneficials/expiry and enabling tools. | source-verified |
| Settled/durable | Beneficial/seedbank markers persist; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Charges dedupe by order id; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `release_beneficials(fieldId, pestId, ...)`, `start_work_order(operation=weed, tool=weeder|hoe)`, `activate_work_order`.
- **Registration/availability:** field-work/beneficial tool entries; `TOOL_REGISTRY:579`.
- **Handler:** beneficial and work-order handlers.
- **Engine mutation:** `beneficials.ts#releaseBeneficials:119`, `#beneficialSuppression:345`; weed tool decision at `application-constraints.ts:733`.
- **Scheduler/Night caller:** scheduler completion calls `crop-operations.ts#applyFieldOperationCompletion:1208`.
- **Persisted state/invariants:** beneficials, seedbank; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** `agronomy.ts#weedCompletionCharges:411` posts once per order (memo-substring dedupe caveat tracked under prompt 41).
- **Exact symbols:** `src/farmbench/engine/beneficials.ts:119,273,345`; `src/farmbench/tools/registry-work-orders.ts:290`; `src/farmbench/engine/crop-operations.ts:1208`; `src/farmbench/engine/agronomy.ts:411`.

## Positive path
Release target-matched beneficials; assert suppression persists and no spray disruption charge.

## Negative / guard path
Release beneficials for a non-target pest or use an ineligible tool; assert rejection with no state mutation.

## Findings raised in this stage
None (weed-specific dedupe finding M-41-1 belongs to prompt 41).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre`, `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`. Historical stage analysis above is retained; no runtime probe was run.
