# Stage 6 — Observation and alerts — `biochar`

Biochar is disclosed through `get_amendment_status` and `Observation.amendmentCount`, but there is no dedicated expiry/uptake alert in the daily observation — important for a 730-day product whose expiry spans a year boundary.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `get_amendment_status` reports records, uptake, water, N credit | source-verified | PASS | src/farmbench/tools/registry/soil-amendments.ts:49-75 |
| `Observation.amendmentCount` present | source-verified | PARTIAL | src/farmbench/engine/observe.ts:707 |
| No amendment expiry/uptake alert kind | source-verified | FINDING (Medium) | src/farmbench/engine/observe.ts#buildObservation:2170; observe-alerts.ts |

## Full trace

- **Public tool/action + exact schema.** `get_amendment_status` (readOnly, phase `*`), daily `observe`.
- **Registration/availability.** Provider-visible read tool.
- **Handler.** `buildObservation:2170` exposes count only.
- **Engine mutation.** None.
- **Scheduler/Night caller.** Refreshed per tick.
- **Persisted state/invariants.** Reads `field.amendments`, clock.
- **Observation/alert.** Gap: no proactive expiry alert for a multi-year product.
- **Ledger/NAV.** `navCents` in observation.
- **Exact source symbols.** `soil-amendments.ts:49-75`; `observe.ts:707,2170`.
- **Evidence class.** Source-verified; runtime not probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed n/a. Effective PARTIAL. Observable PARTIAL. Settled/durable PASS. Repeatable n/a.

## Stage verdict

**Partially functional** — status disclosure present; proactive alert absent.
