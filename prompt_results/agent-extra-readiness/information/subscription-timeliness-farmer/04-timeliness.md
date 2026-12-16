# Stage 4 — Timeliness

Question: do `advisedLagDays` and `advisedVisitCostCents` reflect a real, paid-for reduction in lag?

## What works

- `src/farmbench/engine/info-subscriptions.ts#advisedLagDays` takes the largest `lagReductionDays` among active subscriptions that cover the requested source and subtracts it from the base lag (lines 194–208). `src/farmbench/tools/registry/info-advice.ts` uses it (line 539) for `dueAt = current + lagDays`, the published `lagDays`/`publishedLagDays`, and the staleness multiplier `1 + 0.15*lagDays`.
- `advisedVisitCostCents` returns 0 when any active subscription covers the source (lines 176–186); `get_advice` uses it to skip the ledger posting entirely when zero (source-verified, `info-advice.ts` line ~446 and the `visitCostCents <= 0` branch).
- The delivery really waits: `makePendingAdviceRequest` sets `dueAt = addInfoDays(current, lagDays)` and `advanceAdviceNight` resolves only requests due on or before the clock day (`src/farmbench/engine/market-advice.ts`).

## What is broken or missing

- Reductions are maxed, not summed, so buying a second covering subscription never shortens the lag further (documented "largest covered lag reduction"; by design, but an agent may expect stacking).
- `weather_premium` has `lagReductionDays: 0`, so it buys fidelity and a fee waiver only - no timeliness.

## Evidence

- Source-verified: `info-subscriptions.ts`; `info-advice.ts`; `market-advice.ts#makePendingAdviceRequest`/`#advanceAdviceNight`.
