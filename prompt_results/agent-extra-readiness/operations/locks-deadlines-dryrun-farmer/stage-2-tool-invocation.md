# Stage 2 - Tool invocation

Does `invokeTool` return documented result codes for a blocked or locked call?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Envelope `code`, `status`, `data`. |
| Reachable | Yes | Every tool call goes through `invokeTool` (`dispatcher.ts`, 913). |
| Executed | Yes | Guards run before the handler (`invokeToolCore`, 997-1283). |
| Effective | Yes | Rejections return without invoking the handler. |
| Observable | Yes | Code mapped by `toolStatusForCode`. |
| Settled/durable | N/A | Rejections do not mutate state. |
| Repeatable | Yes | Fixed failure key. |

## Trace

- **Tool/schema:** any registered tool.
- **Handler:** `invokeToolCore`.
- **Guard codes:** `ROUND_BUDGET_EXHAUSTED` (1012), `VALIDATION_ERROR` (1026, 1140, 1261, 1274), `PAYLOAD_TOO_LARGE` (1040), `UNKNOWN_TOOL` (1081), `LIMIT_REACHED` (1066, 1244), `PHASE_NOT_ALLOWED` (1092, 1163, 1221), `EXTERNAL_LABOR_DISABLED` (1112), `TOOL_NOT_AVAILABLE` (1181), `BANKRUPT` (1200), `NO_CREW` (1219).
- **Engine mutation:** none for rejections; failures increment `failureCounts` (1592-1597).
- **Observation/alert:** envelope.
- **Ledger/NAV:** unchanged.
- **Source symbol:** `src/farmbench/runner/dispatcher.ts#invokeTool`.
- **Evidence class:** source-verified.

## Result

Functional. Codes are canonicalized through `requireToolResultCode` (`envelope`, 684, 695), matching `lat.md/error-model.md#Tool result codes`.
