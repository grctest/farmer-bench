# Stage 11 — Failure modes and recovery

**Stage question:** Are underpowered tractor, no-till refusal, wet/frozen field, missing operator, grounded/broken plow, failed cold start, rejected repair and failed auction specific and non-destructive, with a disclosed next tool and no double-charge on retry?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Underpowered -> `IMPLEMENT_INCOMPATIBLE` with hp reason | `engine/machinery.ts:885-900` | source-verified | true |
| No-till -> `TILLAGE_SYSTEM_CONFLICT` | `tools/registry-work-orders.ts:531-540` | source-verified | true |
| No-till refusal lacks `enablingTool` | same | source-verified | gap |
| Missing operator -> `NO_OPERATOR` | `tools/registry-work-order-activation.ts:182` | source-verified | true |
| Grounded/broken -> `MACHINE_OUT_OF_SERVICE` | `registry-work-order-activation.ts:200-212`; `machine-capability.ts` | source-verified | true |
| Rejected repair debits nothing | `tools/registry/machinery-repair.ts:47` | source-verified | true |
| Failed auction -> `not_sold`, relist | `tools/registry/machinery-auction.ts` | source-verified | true |
| No rejected order mutates soil/cash | early returns before `applyEffects`/field writes | source-verified | true |

## Trace

Each guard is evaluated before the order is appended or before `applyEffects`; the rejection returns the original `state`. `buildObservation` (`engine/observe.ts`) surfaces notices with `enablingTool` for machinery alerts.

## Specifics and gaps

- `TILLAGE_SYSTEM_CONFLICT` names the conflict reason but not `set_tillage_system`; an agent must infer the recovery tool (CP-04, Low).
- Retrying after a refusal creates a fresh order id, so no double-till or double-fuel occurs.
