# Stage 4 - Timeliness

Verdict: **works**. Lag reduction is real and fee waiver is real, both scoped to covered sources.

## What the stage promises

`advisedLagDays` and `advisedVisitCostCents` should reflect a real, paid-for
reduction in lag.

## What the code does

- `src/farmbench/engine/info-subscriptions.ts#advisedLagDays` (194-208): takes
  the largest `lagReductionDays` among active subscriptions that cover the
  given source id and subtracts it, floored at 0.
- Live consumer: `src/farmbench/tools/registry/info-advice.ts:538-543` computes
  `lagDays`, used for:
  - `makePendingAdviceRequest` due date `current + lagDays`
    (`src/farmbench/engine/market-advice.ts:330-332`),
  - the published `dueAt`/`decisionUsableAt` (info-advice.ts:750-754),
  - the staleness noise factor `1 + lagDays*0.15` (579).
- `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents` (176-186):
  returns 0 when any active subscription covers the source, else the catalog
  cost. It is used for the `coveredBySubscription` flag
  (info-advice.ts:370-376) and for the actual charge (445-450, 627-646).

## What works

- A market_news subscription shortens the analyst's signal by one day and a
  weather_premium subscription waives the weather-service fee; both are
  catalog-driven (`SUBSCRIPTION_CATALOG`, info-subscriptions.ts:32-85).
- Lag reduction only applies to covered sources, so a weather subscription
  cannot speed up a market read (doc at 188-193).
- Reduced lag also reduces staleness noise, so timeliness and fidelity are
  consistent.

## What is missing

- Fee-waiver metadata is conflated with "free source": a source whose catalog
  cost is 0 is reported as `coveredBySubscription: true` and
  `subscriptionWaiver: true` even with no subscription (finding SUB-01).

Runtime: **not re-probed**.
