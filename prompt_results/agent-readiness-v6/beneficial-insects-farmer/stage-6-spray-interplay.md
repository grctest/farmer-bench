# Stage 6 - Spray interplay

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `spray_field` / spray work orders registered once. |
| Reachable | pass | Requires a sprayable stand and label-legal product.
| Executed | pass | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (lines 1091-1117) filters out this year's active releases when the product id starts with `insecticide-`, and clears greenhouse release records on a covered field.
| Effective | pass | A broad-spectrum insecticide ends the suppression window, so the agent cannot spray and keep the beneficial benefit. Prior-year/expired releases are kept (correctly dead).
| Observable / recoverable | pass | Status reflects the surviving releases after the pass.
| Settled / durable | pass | The field record persists the pruned list.
| Repeatable / economical | pass | Releasing after the spray starts a new cycle.

## Trace

- Engine: `applySprayWorkOrder`, `survivingBeneficials`, REI stamping.
- Persisted state: `field.beneficials`, greenhouse `beneficialReleaseRecords`.
- Ledger/NAV: spray costs; avoided REI/drift/fuel only by not spraying.
- Exact symbols as above.

## Notes

No defect found. The "avoided costs" are real because the spray path itself prices REI, drift, resistance, coverage and fuel; the release path substitutes a cash release fee.
