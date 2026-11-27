# Stage 7 — Cancellation, penalties and failure modes

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Failure | Refusal | Source | Non-destructive |
|---|---|---|---|
| Peak exhaustion | `CONTRACTOR_UNAVAILABLE` | `machinery.ts:2483-2497` | Yes |
| Missing field / wrong phase | `UNKNOWN_FIELD` / phase gate | `machinery.ts:2089-2092`; `registry.ts:667-671` | Yes |
| Below quote (future) | `VALIDATION_ERROR` | `machinery.ts:2346-2362` | Yes |
| Wet/uncured swath | `FORAGE_BALE_BLOCKED` + enabling tool | `machinery.ts:2781-2797`; `forage.ts:665-672` | Yes |
| External labour off | `EXTERNAL_LABOR_DISABLED` | `dispatcher.ts:1016-1029` | Yes |
| Cancellation | 25% + −3 | `machinery.ts:3053-3104`; `coop-system.ts:501-559` | Balanced |

## Trace
`cancel_contractor_booking` charges 25% of locked cost and applies −3 (`machinery.ts:3075-3104`; `coop-system.ts:511-557`); a cancelled recorded-only hire leaves no phantom feed inventory. A blocked bale leaves `state` unchanged at the handler's refusal (`machinery.ts:2787-2796`) before the ledger posting at `2942-2954`, so no cash is charged for a swath that could not be baled. Expired bookings forfeit similarly (`coop-system.ts:914-962`).

## Verdict
**Functional with drift** — penalties and baling refusals are specific and non-destructive; below-quote guard is future-only (BA-03).
