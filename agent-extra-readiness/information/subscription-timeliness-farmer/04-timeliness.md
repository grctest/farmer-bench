# Stage 4 — Timeliness

## Question

Do `advisedLagDays` and `advisedVisitCostCents` reflect a real, paid-for reduction in lag and visit cost — and is the lag reduction correctly scoped to what the subscription covers?

## Intended contract (docs)

`lat.md/information-programs.md#Sensors and subscriptions` (lines 13–17) says subscriptions "charge for timeliness" via `advisedLagDays` plus `advisedVisitCostCents`, and each catalog entry carries `lagReductionDays`, `coveredSourceIds` and `costCents`. `src/farmbench/engine/info-subscriptions.ts:26-31` states a subscription "may waive the per-visit cost of a covered advice source, but … never reveal truth".

## What works

- `advisedVisitCostCents:165-175` is correctly source-scoped: it returns `0` only when an active subscription's `coveredSourceIds` includes the requested `sourceId`, else the published cost. Seed-1: agronomy_service makes `crop_consultant` visit cost `15000 → 0` (covered); `market_analyst` stays `50000` under weather_premium (not covered).
- `advisedLagDays:178-188` is live and produces a real numeric reduction: `get_advice` calls it at `info-advice.ts:146-150`, and the result feeds `stalenessMultiplier = 1 + lagDays * 0.15` (line 166) and `observedAt` (line 245). Seed-1: agronomy_service reduced `crop_consultant` lag `1 → 0`, tightening noise alongside the fidelity multiplier.
- The subscription's `lagReductionDays` and visit-cost waiver are paid-for: the fee is a real cash debit (stage 6), and the waived visit produces no additional ledger entry (`info-advice.ts:187-206` skips `postLedgerEntry` when `visitCostCents <= 0`).

## What is broken or missing for an AI agent

- **`advisedLagDays` is not scoped to the covered source — High (F1).** The helper takes only `(lagDays, subscriptions, current)` and reduces over *all* active subscriptions with `Math.max(maximum, subscription.lagReductionDays)` (`info-subscriptions.ts:183-186`). There is no `sourceId` parameter, unlike `advisedVisitCostCents`. Seed-1 probe: after subscribing to `weather_premium` (covers only `paid_weather_service`, whose lag is already 0), `get_advice market_analyst` — an **uncovered** source — reports lag `1 → 0` while its visit cost remains `50000` and fidelity remains `1`. The agent gets unearned "fresher" market advice from a weather purchase. Agronomy is the only subscription whose `lagReductionDays (1)` actually lines up with a covered lag-bearing source (`crop_consultant`); `market_news` has `lagReductionDays 0` on a lag-1 source, and `weather_premium` has `lagReductionDays 1` on a lag-0 source, so the catalog's lag field is largely inert.
- **Lag is a noise-width/metadata change, not deferred delivery — Low (F6).** The reduced `lagDays` never delays delivery: `get_advice` computes truth from *current* state (`marketPrice` at `info-advice.ts:133-135`, current field quality at 137–142) and returns the observation immediately in both cases. `observedAt` is set to `offsetInfoDays(current, -lagDays)` (line 245) — pure metadata — and at year start the clamp makes even that invisible (probe: `observedAt day 1` before and after a 1→0 lag change). There is no pending-advice queue that resolves an older truth at a later day, so "timeliness" is only a narrower `stalenessMultiplier` band plus a reported date.
- A stale-advice consequence is a *wider* noise band, which is at least directionally sensible; without the scoping fix, though, that band is shaped by subscriptions the source never contracted for.

## Fix

1. Add `sourceId` to `advisedLagDays(lagDays, subscriptions, current, sourceId)` and only reduce over subscriptions whose `coveredSourceIds.includes(sourceId)`; pass `source.id` from `info-advice.ts:146-150`. Add a regression test that a weather subscription does not cut a market-analyst lag.
2. Rebalance `SUBSCRIPTION_CATALOG` (`info-subscriptions.ts:32-85`) so `lagReductionDays > 0` is attached to subscriptions covering lag-bearing sources, or document that timeliness is modeled as an accuracy discount.
3. For genuine timeliness, add a pending-delivery seam: record the request day and resolve the observation `lagDays` later against that day's truth; otherwise rename `lagDays` in the public data to `stalenessDiscountDays` so the metadata is not read as a delivery promise.

## Evidence citations

`src/farmbench/engine/info-subscriptions.ts#advisedLagDays:178-188`, `#advisedVisitCostCents:165-175`, `#SUBSCRIPTION_CATALOG:32-85`; `src/farmbench/tools/registry/info-advice.ts#get_advice:133-150`, `#stalenessMultiplier:166`, `observedAt:245`, `#ledger:187-206`; probe fields `lagScoping`, `fidelityAndDelivery.pre.lagDays`, `fidelityAndDelivery.post.lagDays`, `fidelityAndDelivery.post.observedAt`.
