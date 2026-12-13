# Stage 10 - Failure modes and recovery

Question: are out-of-stage, insufficient cash, blocked label/PHI, weather-washed spray, untreated outbreak, forged efficacy and duplicate treatment each specific, non-destructive and recoverable?

## Evidence matrix

| Case | Behaviour | Evidence | Class | Result |
|---|---|---|---|---|
| Out-of-stage pest | profile excluded, pressure zeroed | `src/farmbench/engine/pests.ts:547-553`; `src/farmbench/engine/agronomy.ts:948-951` | source-verified | pass |
| Insufficient cash | `INSUFFICIENT_FUNDS` at input/work-order paths | `src/farmbench/tools/registry/inputs.ts:557`; `src/farmbench/engine/input-market.ts:842`; `src/farmbench/tools/registry-work-orders.ts:2343` | source-verified | pass |
| Blocked label/PHI/REI/buffer | `LABEL_VIOLATION` or priced violation | `src/farmbench/tools/work-order-label-checks.ts`; `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` | source-verified | pass |
| Weather-washed spray | wind/rainfast/inversion reasons | `work-order-label-checks.ts:27-71,123-166,269-298,384-469` | source-verified | pass |
| Untreated outbreak | outbreak lowers the quality floor | `pests.ts:287-293`; `agronomy.ts:1049-1050,1073-1074,1674-1678` | source-verified | pass |
| Caller-forged efficacy | profile constants; caller keys echoed/rejected | `pests.ts:985-988`; `runner/tool-validation.ts` | source-verified | pass |
| Duplicate treatment | `DUPLICATE_SPRAY` within 7 days | `src/farmbench/engine/application-constraints.ts:1144-1146,1162-1200` | source-verified | pass |
| Missing inventory | queued with `enablingTool: order_input` | `src/farmbench/tools/registry-work-orders.ts:1980-2000` | source-verified | pass |

## Trace

Each rejection returns before committing work or cash with a specific code. Recovery is the normal route: buy/plant the input, wait out PHI/REI or weather, rotate mode, rebook after the duplicate window. No failure path mints a lot or cash.

## Verdict

Failure/recovery: **fully functional**.
