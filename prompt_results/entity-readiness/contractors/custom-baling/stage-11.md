# Stage 11 — Observation and the next enabling tool

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Quotes/share/crew days/week/field/cost/swath conditions/recorded-only/external labour | `machinery.ts:531-581,1982-1999,2455-2458`; `forage.ts:937-943` (`canCut` forecast); `observe.ts:2443` | source-verified | Partial in compact observation |
| Bale alert names next action | `observe-alerts.ts#contractorBookingAlerts:1636-1657` | source-verified | Present for bookings |

## Trace
`contractorBookingAlerts` emits a specific alert for each `baling` booking: cost, "curing/moisture risk stays with you", `manage_forage`, `get_contractor_market`, `cancel_contractor_booking` and the penalty (`observe-alerts.ts:1648-1656`). The market reads publish quotes and score (`machinery.ts:546-578`). Forage forecast gates (`canCut`, rain days) exist in `forage.ts:937-943`. Compact `buildObservation` publishes only `allowExternalLabor` and counts (`observe.ts:2443-2455`), so the agent still needs the market/forage reads for the curing window. Tool responses disclose `recordedOnly` for bookings (`machinery.ts:2457-2458,3023-3027`), which is inaccurate for immediate hires that created a lot (BA-02).

## Verdict
**Partially functional** — a dedicated bale alert exists; the recorded-only disclosure is branch-inconsistent.
