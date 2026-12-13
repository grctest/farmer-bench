# Stage 4 - Treatment

**Verdict: Partially functional. Booking gates are strong; the threshold decision is not re-validated at activation (IPM-01).**

`spray_field` checks the spray window, drift risk, scouting threshold freshness and resistance, label rate, duplicate product, then creates a spray work order with label checks. Activation binds a machine and operator and re-runs the standard label/REI/weather gates. Completion applies coverage efficacy, consumes inventory, stamps resistance and books residue/REI.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `spray_field` | `field-work.ts` spray entry (`:380-470`) | source-verified |
| Exposed | `activate_work_order` | `scheduler.ts:372-445` → `activateOperationWorkOrder` (`registry-work-order-activation.ts`) | source-verified |
| Reachable | window and drift | `closedWindowBlock` (`field-work.ts:387-390`), `sprayDriftDecision` (`:393-417`) | source-verified |
| Reachable | threshold + resistance | `sprayThresholdBlock` (`:417-420`) | source-verified |
| Reachable | label rate, duplicate product | `labelRateExceeded` (`:421-433`), `duplicateSprayForField` (`:434-454`) | source-verified |
| Executed | work-order creation | `createSprayWorkOrder` (`registry-work-orders.ts:2065-2100`) | source-verified |
| Executed | activation re-checks | `checkStandardSprayBlocks` (`registry-work-order-activation.ts:725`) | source-verified |
| Effective | stage recorded from state, not caller | `createSprayWorkOrder` records field stage (`lat.md` claim, source: `registry-work-orders.ts`) | source-verified |
| Effective | label/re-entry/buffer/resistance | `applySprayLabelChecks` (`work-order-label-checks.ts:91`), `checkStandardSprayBlocks` (`:514`) | source-verified |
| Effective | completion efficacy and once-only effects | `applySprayWorkOrder` (`crop-operations.ts`), `sprayCoverageEfficacy` (`crop-interventions.ts`) | source-verified |
| Effective | inventory consumption | `crop-operations.ts` spray completion | source-verified |
| Observable | rejection codes and enabling tools | `ENABLING_TOOL_REQUIRED` + `SCOUT_REQUIRED` (`field-work-resistance.ts:20-27`, `:168-180`), `RESISTANCE_LIMIT` (`:257-269`) | source-verified |
| Recoverable | queue then activate | work order stays proposed/queued; activation path exists | source-verified |
| Settled | input cost and completion fuel/labour | work-order completion path (`scheduler/index.ts`) | source-verified |
| Repeatable | duplicate product per field/year refused | `DUPLICATE_SPRAY` (`field-work.ts:434-454`) | source-verified |
| Runtime | a spray cycle | not executed | not re-probed |

## Evidence Matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| No spray without a fresh matching scout on crops with a pest profile | `sprayThresholdBlock` (`field-work-resistance.ts:157-197`) | source-verified |
| Below-threshold latest scout refuses the spray | `BELOW_ACTION_THRESHOLD` (`:198-221`) | source-verified |
| Same-mode resistance at 0.9 refuses | `SPRAY_RESISTANCE_GATE = 0.9` (`:28`), `:262-269` | source-verified |
| Threshold gate runs only at booking | sole caller `field-work.ts:417`; activation calls only label/standard blocks | source-verified |
| A paused spray can resume after the scout is stale | carry-over resume path (`scheduler/index.ts:1685-1900`) with no threshold re-check | source-verified (path), not runtime-probed |

## Gaps

- **IPM-01 (Medium):** `sprayThresholdBlock` is invoked only from `spray_field` (`field-work.ts:417`). A booked spray that waits (weather pause, queue, resume) is activated later by `activate_work_order`/`resume_work_order`, whose checks are label/REI/weather only (`registry-work-order-activation.ts:725`). By then the 45-day scout freshness (`SPRAY_SCOUT_FRESHNESS_DAYS`) may have lapsed or a newer low-pressure scout may exist, so the threshold decision that justified the spray is not revalidated. Fix: call `sprayThresholdBlock` in the activation path for `spray` orders (before any capacity binding), with the same rejection codes.
- Completion settlement and inventory consumption were confirmed at their owners but not re-derived line by line.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
