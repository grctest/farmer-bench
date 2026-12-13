# Stage 10 - Failure modes and recovery

Question: are out-of-stage, insufficient cash, blocked label/PHI, weather-washed spray, untreated outbreak, forged efficacy and duplicate treatment each specific, non-destructive and recoverable?

## Evidence matrix

| Case | Behaviour | Evidence | Class | Result |
|---|---|---|---|---|
| Out-of-stage pest | profile excluded and pressure zeroed | `src/farmbench/engine/pests.ts:547-553`; `src/farmbench/engine/agronomy.ts:948-951` | source-verified | pass |
| Insufficient cash | input purchase and work-order paths return `INSUFFICIENT_FUNDS` | `src/farmbench/tools/registry/inputs.ts:557`; `src/farmbench/engine/input-market.ts:842`; `src/farmbench/tools/registry-work-orders.ts:2343` | source-verified | pass |
| Blocked label/PHI/REI/buffer | `LABEL_VIOLATION` with blocks, or priced violation under the default policy | `src/farmbench/tools/work-order-label-checks.ts` per `lat.md/tool-domains.md:45`; `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` | source-verified | pass |
| Weather-washed spray | wind/rainfast/inversion gates publish reasons | `src/farmbench/tools/work-order-label-checks.ts:27-71,123-166,269-298,384-469` | source-verified | pass |
| Untreated outbreak | pest-outbreak raises the loss floor (0.25 -> 0.5) | `src/farmbench/engine/pests.ts:287-293`; `src/farmbench/engine/agronomy.ts:1049-1050,1073-1074,1674-1678` | source-verified | pass |
| Caller-forged efficacy | efficacy/cost are profile constants or catalog-derived; caller keys are echoed or rejected | `pests.ts:985-988`; `src/farmbench/runner/tool-validation.ts` (ignored-argument policy) | source-verified | pass |
| Duplicate treatment | `DUPLICATE_SPRAY` inside 7 days | `src/farmbench/engine/application-constraints.ts:1144-1146,1162-1200` | source-verified | pass |
| Missing inventory | queued with `enablingTool: order_input` | `src/farmbench/tools/registry-work-orders.ts:1980-2000` | source-verified | pass |

## Trace

Each rejection returns before committing work or cash, and the codes are specific. The stage tag cannot be forged (`registry-work-orders.ts:1837-1858`). Recovery is the normal spray path: buy/plant the missing input, wait out PHI/REI or weather, rotate mode, then rebook after the duplicate window. No failure path mints a lot or cash.

## Verdict

Failure/recovery: **fully functional**.
