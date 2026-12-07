# Stage 11 — Failure modes and recovery

**Stage question:** Are underpowered tractor, no-till/policy refusal, wet/frozen field, missing operator, grounded/broken subsoiler, failed cold start, rejected repair, an uneconomic fuel bill and failed auction specific and non-destructive, with disclosed recovery?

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
| Underpowered -> hp reason | `engine/machinery.ts:885-900` | source-verified | true |
| No-till -> `TILLAGE_SYSTEM_CONFLICT` | `tools/registry-work-orders.ts:531-540` | source-verified | true |
| No-till lacks `enablingTool` | same | source-verified | gap |
| Deep settings -> `INVALID_TILL_SETTINGS` with bounds | `tools/registry-work-orders.ts:835-847` | source-verified | true |
| Missing operator -> `NO_OPERATOR` | `registry-work-order-activation.ts:182` | source-verified | true |
| Grounded/broken -> `MACHINE_OUT_OF_SERVICE` | `registry-work-order-activation.ts:200-212` | source-verified | true |
| Rejected repair debits nothing | `machinery-repair.ts:47` | source-verified | true |
| Failed auction -> `not_sold` then relist | `machinery-auction.ts` | source-verified | true |

## Trace

Guards run before order append or `applyEffects`; rejection returns the input state. `INVALID_TILL_SETTINGS` returns the bounds so the agent can correct the values. `buildObservation` surfaces machinery alerts with `enablingTool`.

## Specifics and gaps

- No-till refusal lacks an explicit enabling tool (SS-04).
- The deep-argument names are not advertised by the `start_work_order` schema description; an agent must discover them from validation errors (SS-01).
- Retry creates a new order id, so no double-rip or double-fuel.
