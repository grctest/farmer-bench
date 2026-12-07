# Stage 11 — Failure modes and recovery

**Stage question:** Are the enumerated failures specific and non-destructive, with a disclosed next tool and no double-charge on retry?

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
| Underpowered -> specific hp reason | `engine/machinery.ts:885-900` | source-verified | true |
| No-till -> `TILLAGE_SYSTEM_CONFLICT` | `tools/registry-work-orders.ts:531-540` | source-verified | true |
| No-till lacks `enablingTool` | same | source-verified | gap |
| Missing operator -> `NO_OPERATOR` | `registry-work-order-activation.ts:182` | source-verified | true |
| Grounded/broken -> `MACHINE_OUT_OF_SERVICE` | `registry-work-order-activation.ts:200-212` | source-verified | true |
| Rejected repair debits nothing | `machinery-repair.ts:47` | source-verified | true |
| Failed auction -> `not_sold` then relist | `machinery-auction.ts` | source-verified | true |

## Trace

Guards run before order append or `applyEffects`; rejection returns the input state. `buildObservation` surfaces machinery alerts with `enablingTool`.

## Specifics and gaps

- No-till refusal lacks an explicit enabling tool (FC-03).
- A retry creates a new order id, so no double-till or double-fuel.
