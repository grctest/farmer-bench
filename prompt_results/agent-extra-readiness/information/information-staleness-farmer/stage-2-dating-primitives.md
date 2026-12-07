# Stage 2: Dating primitives

Do `addInfoDays` and `offsetInfoDays` advance dates correctly across the 365-day clock?

- Stage gate: Executed + Effective
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| `infoDate` rejects invalid dates | Pass | `info-state.ts:296-304` rejects `yearIndex < 0` and day outside 1..365 |
| `addInfoDays` wraps into the next year | Pass | `info-state.ts:307-316` converts `yearIndex*365 + day - 1 + days`, then floor/mod back |
| `addInfoDays` rejects negative offsets | Pass (by design) | `info-state.ts:308-310` throws; signed shifts use `offsetInfoDays` |
| `offsetInfoDays` accepts signed offsets | Pass | `info-state.ts:335-343` |
| `offsetInfoDays` clamps at absolute day zero | Pass | `info-state.ts:339` `Math.max(0, ...)` |
| `compareInfoDates` orders on absolute day | Pass | `info-state.ts:319-321` |

## Trace

- Tool/schema: internal primitives, no tool.
- Registration/availability: exported from `engine/info-state.ts`.
- Handler: n/a.
- Engine mutation: pure date arithmetic.
- Scheduler/Night caller: used by every dated record writer (`imagery.ts:195`, `consultation.ts:415,435`, `info-subscriptions.ts:108`, `info-sensors.ts:140`, `market-advice.ts:331-332`, `shop.ts:182,335,609`).
- Persisted state/invariants: `InfoDate` shape enforced on write.
- Observation/alert: n/a.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/info-state.ts:307`, `:335`
- Evidence class: source-verified

## What works

The fixed 365-day calendar is implemented once and reused. A date at day 365 plus one day lands on year+1 day 1; a signed offset below zero clamps to day 1 of year 0.

## What is broken or missing for an AI agent

Nothing. `offsetInfoDays`' single live caller (`info-advice.ts:611`, provisional label day = current − lag) is exactly the "signals dated relative to the current phase" use the lens asks about.
