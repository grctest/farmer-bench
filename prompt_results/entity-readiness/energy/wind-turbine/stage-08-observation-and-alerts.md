# Stage 8 — Observation and alerts

## Stage question

Do the status tools and observations disclose condition, capacity, floor, export share, due day, the applied wind signal and the next enabling tool?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Read tools registered, phase `*`. |
| Reachable | Pass | source-verified | No prerequisites. |
| Executed | Pass | source-verified | Pure projections. |
| Effective | Partial | source-verified | WI-02: regime multiplier not shown; constant-gated export slice. |
| Observable | Partial | source-verified | No pending-export alert/deadline. |
| Settled & durable | N/A | — | Read-only. |
| Repeatable | Pass | source-verified | Deterministic. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Wind site status fields | `diversification.ts` 477-505 | source-verified | Includes `lastSettledWindMultiplier`, `energyWindReferenceMs`. |
| Today's wind | 464-476 | source-verified | `windMs` and `solarMjToday`. |
| Power status | `operations.ts` 858-889 | source-verified | Quote/share/due day/last export day. |
| Export slice gate | `observe-views.ts` line 1268 | source-verified | Always true because `digesterNavDeltaCents()` is constant 200,000. |
| Energy settlement alert | searched `observe-alerts.ts` | source-verified | Absent; only power-outage alerts. |
| WI-02 disclosure | `get_power_status` has no wind fields | source-verified | Regime multiplier applied in weather is invisible. |

## Trace

`get_enterprise_status` → site + structure → `energySiteStatus` → weather today via `regimeWeatherForDay` → `get_power_status` → `powerExportQuoteCents` → `buildObservation` → `energyExport` slice → alerts (power only).

## Source-verified specifics and gaps

- WI-02 remains: the agent sees today's `windMs` and, after the fact, `lastSettledWindMultiplier`, but not the regime multiplier the weather layer applied.
- The `energyExport` slice is always emitted (EN-WIN-08, Low).
- No alert for an unsettled wind contract or pending export balance.
