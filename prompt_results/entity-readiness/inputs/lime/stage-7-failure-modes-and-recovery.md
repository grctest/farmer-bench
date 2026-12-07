# Stage 7: Failure modes and recovery

Entity `lime`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Failure | Rejection | Non-destructive? | Class |
|---|---|---|---|
| Insufficient inventory (booking) | `INSUFFICIENT_INVENTORY` with requested/available tons ([[../../../src/farmbench/tools/registry-work-order-lime.ts]]:103-108) | Yes, before work order | source-verified |
| Insufficient cash (purchase) | `INSUFFICIENT_FUNDS` ([[../../../src/farmbench/engine/input-market.ts]]:839-848) | Yes, before ledger | source-verified |
| pH at/above ceiling | `LIME_AGRONOMIC_WINDOW_CLOSED` (registry-work-order-lime.ts:166-172) | Yes | source-verified |
| Missing/inadequate spreader | `LIME_SPREADER_REQUIRED` with reason and `enablingTool` (registry-work-order-lime.ts:130-165) | Yes | source-verified |
| Wrong product/unit | `VALIDATION_ERROR` (registry-work-order-lime.md handler lines 43-56) | Yes | source-verified |
| Caller-forged rate | Bounded to (0,10] t/ac (registry-work-order-lime.ts:62-76); VRA path derives the rate from soil state (357-360) | Bound | source-verified |
| Duplicate booking | **Not rejected**: two orders can pass against the same tons, then completion throws ([[../../../src/farmbench/engine/crop-operations.ts]]:689-693) | **No** | source-verified |
| Out-of-window | No crop-stage gate for lime (only the pH ceiling) | n/a | source-verified |

## Trace

- Validation precedes `createOperationWorkOrder` (registry-work-order-lime.ts:177).
- The completion throw is a `TypeError` with no recovery path in the handler.

## Findings

- **L-1 (High):** double-booking can crash completion (see findings).
- **L-5 (Low):** the lime spreader kit is a real prerequisite; it is reachable via `buy_machine`/`configure_machine`, so it is friction rather than a hidden gate.

## Stage verdict

**Partial.** Most rejections are specific and non-destructive, but the duplicate path is destructive.
