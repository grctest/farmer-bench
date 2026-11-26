# Stage 11 — Observation and the next enabling tool

Persona: seed `farmbench-audit-baling-2026`, `standard`, default opening, 365-day horizon. **Source-verified**; no runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_machinery_status`, `get_contractor_market`, `get_shared_market`, `buildObservation` contractor view |
| Reachable | Pass | read tools phase `*` |
| Executed | Pass (source) | quote/booking views computed each observation |
| Effective | Partial | quotes/bookings/score disclosed; curing/moisture/recorded-only not tied to a bale booking |
| Observable + recoverable | Fail | no alerts naming wait/rebook/meet-quote/accept-recorded-only/cancel (CB-04) |
| Settled + durable | Pass | notices for settle/defer/expire |
| Repeatable + economical | Partial | two tools disagree on remaining capacity (CB-05) |

## Evidence matrix

| Claim | Exact source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| `buildObservation` discloses external labour | `observe.ts:1309,1749` (`allowExternalLabor`) | source-verified | Pass |
| `buildObservation` discloses booked week/field/locked cost | `observe-views.ts:2372-2384` exposes `id`, `dueDay`, `dueYearIndex`, `amountCents` — **not** `productId`/`supplierId` (service/field) | source-verified | Partial |
| 8-week quotes / booked share / remaining crew-days in observation | quotes are in tool output (`machinery.ts:206-233,851-882`), **not** in `buildObservation` | source-verified | Partial |
| Swath/curing/moisture conditions disclosed next to the bale cost | `forage.ts:788` "Forage ready to bale" alert is independent; no bale-booking link | source-verified | Fail |
| Recorded-only semantics disclosed | tool description `machinery.ts:893` only; no observation text | source-verified | Fail (CB-04) |
| Alerts name next enabling action | no contractor alerts in `observe-alerts.ts`; CB-04 | source-verified | Fail |
| `get_contractor_market` vs `get_machinery_status` capacity parity | status uses `contractorAdjustedRemainingPct` (`machinery.ts:214-217`); market uses raw `quote.remainingCapacityPct` (`machinery.ts:861`) | source-verified | **Fail (CB-05)** |
| Settlement notices specific | `coop-system.ts:441,471,508` | source-verified | Pass |

## Full trace

- **Public tool/action + schema:** `get_machinery_status` (phase `*`, zero-arg schema), `get_contractor_market` (phase `*`), `get_shared_market` (`foundation.ts:148,817`), `buildObservation` (`observe.ts`).
- **Registration/availability predicate:** `registry.ts:498-517`; reads not gated by external labour.
- **Handler:** `machinery.ts:190-303`, `851-882`; `advanced-systems.ts:1796-1812` for shared market.
- **Engine mutation:** none; read-only projections.
- **Scheduler/Night caller:** none; Night writes notices consumed by the next observation (`coop-system.ts:417-511`).
- **Persisted state + invariants:** `notices`, `scheduled`, `reputation` persisted; `observe-views.ts:2372-2384` derives booking view from `scheduled`.
- **Observation/alert:** `observe.ts:1713,1749,1828`; `observe-views.ts:2372-2384,2452`; `observe-alerts.ts` has no contractor/bale alerts.
- **Ledger/NAV settlement:** `finance.navCents` snapshot in observation (`observe.ts:1763-1771`) reflects the expense via cash.
- **Exact source symbols:** as in the matrix. Evidence class **source-verified**.

## Stage verdict

Observation plumbing exists but the **next-action guidance and recorded-only disclosure are missing** (CB-04) and two capacity reads disagree (CB-05).
