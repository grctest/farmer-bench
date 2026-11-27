# Stage 7 — Cancellation, penalties and failure modes

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Failure | Refusal | Source | Non-destructive |
|---|---|---|---|
| Peak exhaustion | `CONTRACTOR_UNAVAILABLE` | `machinery.ts:2483-2497` | Yes |
| Missing field / wrong phase | `UNKNOWN_FIELD` / phase gate | `machinery.ts:2089-2092`; `registry.ts:667-671` | Yes |
| Below quote (future) | `VALIDATION_ERROR` | `machinery.ts:2346-2362` | Yes |
| No lot on immediate haul | `ENABLING_TOOL_REQUIRED` → `schedule_delivery` | `machinery.ts:2551-2561` | Yes |
| Unknown lot / insufficient bushels | `UNKNOWN_LOT` / `VALIDATION_ERROR` | `machinery.ts:2563-2578` | Yes |
| External labour off | `EXTERNAL_LABOR_DISABLED` | `dispatcher.ts:1016-1029` | Yes |
| Cancellation | 25% + −3 | `machinery.ts:3053-3104`; `coop-system.ts:501-559` | Balanced |

## Trace
`cancel_contractor_booking` charges 25% of locked cost and applies −3 (`machinery.ts:3075-3104`; `coop-system.ts:511-557`). A cancelled recorded-only hire removes the item before Night, so no phantom delivery receivable can be posted. `applyHaulWorkOrder` throws a `TypeError` for an unavailable lot (`crop-haul.ts:151-155`) — the handler pre-validates `lotId` and bushels (`machinery.ts:2547-2578`) so this is unreachable from a well-formed tool call; a source-level guard remains.

## Verdict
**Functional with drift** — penalties correct; below-quote guard is future-only (HL-03).
