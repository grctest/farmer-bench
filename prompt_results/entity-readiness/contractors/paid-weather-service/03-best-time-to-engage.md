# Stage 3 - Best time to engage

**Gate (Reachable):** the agent can see fee, accuracy, freshness and free alternatives before subscribing; with 0-day lag and `ADVICE_FRESHNESS_DAYS = 3` a forecast bought on the morning of a work window is usable.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Fee/accuracy/lag/owner-hours visible pre-purchase | No-source `get_advice` response carries the full `sources` array including `costCents`, `accuracy`, `bias`, `lagDays`, `ownerHours` and `coveredBySubscription` (`src/farmbench/tools/registry/info-advice.ts:362-378`, `:405`); `buildObservation.adviceSources` repeats it (`src/farmbench/engine/observe.ts:4157-4166`) | source-verified |
| Free alternatives visible | `extension_bulletin` and `neighbour_coffee` appear in the same `sources`/`adviceSources` lists (`info-network.ts:53-70`) | source-verified |
| Freshness window published before and after purchase | `ADVICE_FRESHNESS_DAYS = 3` (`info-advice.ts:71`) returned as `freshnessDays` in the no-source response (`:401`) and in the buy response (`:766`); `expiresAt = addInfoDays(current, 3)` (`:614`) | source-verified |
| 0-day lag is real | `lagDays = advisedLagDays(source.lagDays=0, ...)` clamps to `>= 0` (`src/farmbench/engine/info-subscriptions.ts:194-208`); `stalenessMultiplier = 1` and `decisionUsableAt = dueAt = current` (`info-advice.ts:580`, `:751-755`) | source-verified |
| 0 owner-hours is real | `chargeAdviceHours(..., source.ownerHours=0)` (`info-advice.ts:683-693`); the `NO_OPERATOR` check at `:499-510` cannot trip on the paid source alone | source-verified |
| Available in every phase, including work-window mornings | `phase: '*'` and no `available`/`prerequisite` predicate (`info-advice.ts:236-244`); admitted by `availableToolsForState` (`src/farmbench/tools/registry.ts:1054-1088`) | source-verified |
| Work-window timing is disclosed | `get_weather_forecast` returns up to 7 daily forecasts keyed by target day (`src/farmbench/tools/registry/observe.ts:497-589`); cached work-window day is day+1 because the clock advances before Night systems (`lat.md/weather.md:76-82`, committed-artifact) | committed-artifact + source-verified |
| Signal delivered the same night | `makePendingAdviceRequest` sets `dueAt = current` for lag 0 (`src/farmbench/engine/market-advice.ts:327-330`); `advanceAdviceNight` resolves due requests on the next Night (`market-advice.ts:355-368`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_advice` (discovery call with no `source`; purchase call with `source`+`topic`), `get_weather_forecast` (`days` 1–7), `get_subscriptions`.
- **Registration/availability predicate:** both `get_advice` and `get_weather_forecast` are `phase: '*'`, no prereq.
- **Handler:** `infoAdviceToolEntries[0].invoke`; `observeToolEntries` `get_weather_forecast` (`observe.ts:506`).
- **Engine mutation:** none for discovery; purchase charges and stages (stage 1).
- **Scheduler/Night caller:** `advanceAdviceNight` at Night (`finance-system.ts:185`).
- **Persisted state and invariants:** fresh `AdviceRead` expires on `current+3`; `infoNotExpired` is inclusive (`src/farmbench/engine/info-state.ts:337-345`).
- **Observation/alert:** expiry warning begins at `daysToExpiry <= 2` (`info-state.ts:263-305`), so the agent is warned before the 3-day window lapses.
- **Ledger/NAV settlement:** n/a for discovery.
- **Exact source symbols:** `ADVICE_FRESHNESS_DAYS`, `advisedLagDays`, `advisedVisitCostCents`, `chargeAdviceHours`, `addInfoDays`, `infoNotExpired`, `advanceAdviceNight`.
- **Evidence class:** source-verified (design-doc timing statements marked committed-artifact).

## Assessment

**Pass.** All pre-purchase disclosures and the 0-day / 0-hour / 3-day-freshness mechanics are present and reachable in every phase, so buying on the morning of a work window is supported. No runtime replay was performed.
