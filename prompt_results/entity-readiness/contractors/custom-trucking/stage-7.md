# Stage 7 — Cancellation, penalties and failure modes

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Failure | Refusal | Source | Non-destructive |
|---|---|---|---|
| Peak exhaustion | `CONTRACTOR_UNAVAILABLE` | `machinery.ts:2483-2497` | Yes |
| Missing field / wrong phase | `UNKNOWN_FIELD` / phase gate | `machinery.ts:2089-2092`; `registry.ts:667-671` | Yes |
| Below quote (future) | `VALIDATION_ERROR` | `machinery.ts:2346-2362` | Yes |
| No lot / insufficient bushels | `ENABLING_TOOL_REQUIRED` / `VALIDATION_ERROR` | `machinery.ts:2551-2578` | Yes |
| External labour off | `EXTERNAL_LABOR_DISABLED` | `dispatcher.ts:1016-1029` | Yes |
| Cancellation | 25% + −3 | `machinery.ts:3053-3104`; `coop-system.ts:501-559` | Balanced |

## Trace
`cancel_contractor_booking` charges 25% of locked cost and applies −3 (`machinery.ts:3075-3104`; `coop-system.ts:511-557`); expired/missed-window bookings forfeit similarly (`914-962`). A cancelled recorded-only hire leaves no phantom delivery receivable. No CDL/axle refusal is available from this tool (stage 6). `applyHaulWorkOrder` throws on unavailable lot (`crop-haul.ts:151-155`), pre-validated by the handler (`machinery.ts:2547-2578`).

## Verdict
**Functional with drift** — penalties correct; below-quote guard future-only (TR-03) and CDL guard absent here.
