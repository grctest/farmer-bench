# Verification

How this audit was produced, what was checked, and what was not.

## Scope and setup

- Prompt: `prompts/extra-prompts/operations/03-work-order-lifecycle-farmer.md`.
- Target: `prompt_results/agent-extra-readiness/operations/work-order-lifecycle-farmer/`.
- Declared setup for the persona walk: seed `1`, ruleset `realism_v1`, standard diversified opening, 365-day horizon.

## Method

- Read the permitted design docs (all non-test `lat.md` docs plus `README.md`), with emphasis on `lat.md/scheduler.md#Work orders`.
- Traced the lifecycle through source: `engine/scheduler/work-orders.ts` (vocabularies, `ALLOWED`, `assertTransition`, every transition helper, `completeWorkOrder`), `engine/scheduler/carry-over.ts`, `engine/scheduler/index.ts` (dispatch, completion settlement, `requeueBlockedWorkOrder`), `engine/water-rights.ts`, `engine/animal-enterprises.ts`, `engine/operations-log.ts`, `engine/state/invariants.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`, `tools/registry-work-order-zones.ts`, `tools/registry-work-order-planting.ts`, `tools/registry/scheduler.ts`, `tools/registry/delegation.ts`, `tools/registry/infrastructure.ts`, `tools/registry/field-work.ts`, `tools/registry/observe.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `tools/tool-codes.ts`, `runner/phase-advance.ts`.
- Enumerated operation and status literals across the tree with source greps to check vocabulary completeness.
- Read relevant unit-test intent only where useful; no tests were executed.

## What was NOT done (and why)

- **No runtime probes** (no fixed-seed dispatcher probe), per the batch rules; all behavior is source-derived and marked not re-probed.
- **No test suite or check chain** was run.
- **No edits** to source, tests, catalogs, configuration or `lat.md/`; only this target folder was written.

## Environment

- The workspace mount was fully readable; no EIO errors were encountered on any path used here.

## Confirmation summary

| Guarantee | Status |
| --- | --- |
| `WORK_ORDER_STATUSES` is the runtime set | Verified in source (types + invariant gate) |
| `WORK_ORDER_OPERATIONS` is the accepted set | Verified in source (types + `start_work_order` + invariant gate) |
| Helper transitions follow `ALLOWED` | Verified in source |
| Illegal transitions are domain errors | Verified in source (the suspected `TypeError` seam is **refuted**) |
| Terminal orders cannot be rebound to field/operation | No path found |
| Terminal orders are fully immutable | **Failed** - `FB-03-01`, `FB-03-04` |
| `completeWorkOrder` is the single completion path | **False** - `FB-03-01` |
| `activate_work_order` resume parity | **Gap** - `FB-03-02` |
| Lifecycle guards never surface as harness faults | Latent risk - `FB-03-03` |
| Legal next operations observable | **Missing** - `FB-03-05` |
| Transition audit trail in a year's evidence | Missing (stage 8) |

## Limits

Source reading cannot prove runtime behavior. Whether a reopened bale-block order can actually re-run completion hooks depends on scheduler re-dispatch and was not re-probed; it is stated as a risk, not a confirmed double settlement. The operation/status literal scans are textual, though the typed unions make an unnoticed literal unlikely.
