# Stage 6 — Label gates

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`spray_field` with product, rate, zones, setup, operator, ticket; rate/crop/stage/buffer/wind/REI/PHI/resistance checks, activation, contamination debit.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `spray_field` registered once; alias keys (`product`, `rate`, `rateLPerAc`) admitted. | source-verified |
| Reachable | booking gate + activation prerequisites; work-order variants. | source-verified |
| Executed | `applySprayLabelChecks` blocks; `applySprayWorkOrder` settles. | source-verified |
| Effective | inventory consumed, efficacy/residue/REI written; but per-machine debit not consumed. | source-verified — M-36-3 |
| Observable/recoverable | specific blocking reasons; advisory violations priced once. | source-verified |
| Settled/durable | one completion settlement; `assertStateInvariants`. | source-verified |
| Repeatable/economical | rejection is non-destructive; second pass works. | source-verified |

## Complete trace
- **Tool/action and schema:** `spray_field`, `activate_work_order`.
- **Handler:** `registry-work-orders.ts#createSprayWorkOrder`; `work-order-label-checks.ts#applySprayLabelChecks`.
- **Engine mutation:** inventory draw; `recordSprayResidue` writes machine residue (`:1002-1007`); contamination rolled on override without `machineId`.
- **Scheduler/Night caller:** `crop-completion.ts:2662` and `registry/machinery.ts:2902` call `applySprayWorkOrder`.
- **Persisted state/invariants:** `checkApplicationLabel`, `#stageAllowed`, `#bufferMet`, `#resistanceFactorAfterSpray`.
- **Observation/alert:** label notices in `buildObservation`.
- **Ledger/NAV:** product cost posted once at completion.
- Exact symbols: src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks / #BLOCKING_LABEL_REASONS; src/farmbench/engine/application-constraints.ts#checkApplicationLabel / #resistanceFactorAfterSpray; src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField:23.

## Positive path
Book and activate a label-clean zoned spray; assert inventory draw and completion.

## Negative / guard path
Book an incompatible load without cleanout; assert `UNCLEANED_CHANGEOVER` and no inventory leak.

## Findings raised in this stage
M-36-3 (Medium, efficacy/debit path).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
