# 01 — Orientation: can the agent see advice sources before a sale?

**Requirement:** the agent must be able to discover the available advice sources and their published accuracy before it commits to a sale.

## What works (runtime-probed, seed 1)

- `availableTools(session)` on day 1 morning exposes `get_advice`, `get_value_of_information` and `get_observation`. `sell_spot` is deliberately absent until the evening phase (`phase: 'E'`), so the agent sees the advice tools before any sale is possible. Evidence: `probes/probe-orientation.seed1.out` (`toolsExposed`).
- `get_advice {}` with no `source` is a free guide. On seed 1 it returns all 8 sources with `id`, `kind`, `accuracy`, `bias`, `costCents`, `lagDays`, `ownerHours`, `conflictOfInterest`, `coveredBySubscription`, plus `capBps: 100` and `advisoryOnly: true`. No cash is charged and no read is staged. Evidence: `probes/probe-orientation.seed1.out` (`GET_ADVICE_GUIDE`).
- `get_observation` returns 7 seeded briefing rumours on day 1 before any advice purchase, each with a published `reliability` band and scaled `confidence`. Evidence: `probes/probe-orientation.seed1.out` (`observationRumours`).
- `get_value_of_information` is reachable in morning and returns its descriptive portfolio plus the published sensor/subscription/scouting/trial/forecast pricing tables with enabling tools. Evidence: `probes/probe-orientation.seed1.out` (`VALUE_OF_INFORMATION`).

## What is broken or missing

### 1. `get_observation.info.adviceSources` is absent on a fresh run (Low)

On a fresh seed-1 run, `get_observation` has no `info` slice at all because `state.extendedSystems.infoNetwork` is `undefined` until the first advice read or subscription write. `buildObservation` only builds the `info` view when `infoNetwork !== undefined`:

- `src/farmbench/engine/observe.ts#buildObservation` (`const infoNetwork = state.extendedSystems?.infoNetwork; ... infoView = infoNetwork === undefined ? undefined : ...`)
- `src/farmbench/engine/observe.ts#buildObservation` only publishes `adviceSources` inside that `infoView`.

Observed: `probes/probe-rumour-and-delivery.seed1.out` (`FRESH_OBSERVATION.infoSlicePresent: false`). The free `get_advice` guide fully covers orientation, so this is a discoverability wart rather than a blocker. Fix in `findings-and-fixes.md` F4.

### 2. `coveredBySubscription` is true for free sources with no subscription (Low)

In `get_advice` the source list computes:

- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` → `coveredBySubscription: advisedVisitCostCents(source.id, source.costCents, info.subscriptionRecords, current) === 0`
- `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents` returns `covered ? 0 : sourceCostCents`.

A zero-cost source (`neighbour_coffee`, `extension_bulletin`, `farm_lender`, `equipment_dealer`) is therefore labelled `coveredBySubscription: true` even with 0 active subscriptions. Observed on seed 1 with no subscriptions: `neighbour_coffee` and `extension_bulletin` both show `coveredBySubscription: true`. Evidence: `probes/probe-orientation.seed1.out` (`GET_ADVICE_GUIDE.sources`). Fix in F2.

## What the docs intend

- `lat.md/information-programs.md` (Advice and rumours): sources publish accuracy 0.55–0.9, bias 0.01–0.2, a cost, a lag and a conflict flag; `get_advice` reports them rather than hides them.
- `lat.md/information-programs.md` (Information dating): retained advice reads carry expiry and freshness.
- `lat.md/events-markets.md` (Markets and prices): every quote is state-derived and callers cannot set settlement prices.

## Verdict for this stage

**Works.** Orientation is reachable through the free `get_advice` guide and `get_observation.rumours`; the `get_observation.info` slice and the `coveredBySubscription` label have minor defects.
