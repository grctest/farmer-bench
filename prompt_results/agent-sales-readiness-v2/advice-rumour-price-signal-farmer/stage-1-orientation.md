# Stage 1 — Orientation

The agent must see available advice sources and their published accuracy before a sale. Discovery works through `get_advice`, but the generic observation surfaces no signal slice, no accuracy/quality summary and no rumours, so perception depends on exact tool knowledge.

## What works

- `get_advice` is registered (`src/farmbench/tools/registry/info-advice.ts:44-48`, spread at `src/farmbench/tools/registry.ts:122`) and lists the eight published sources with accuracy, bias, cost, lag, conflict flag and owner hours (`info-advice.ts:67` region; source data at `src/farmbench/engine/info-network.ts:48-129`).
- `get_observation` attaches live seeded rumours to its result (`src/farmbench/tools/registry/observe.ts:264-280`) using `seededBriefingRumours` with the session seed.
- `get_value_of_information` summarizes the information portfolio (sensors, subscriptions, scouting, trials, forecast calibration) and is reachable (`src/farmbench/tools/registry/info-value.ts:68-123`, `registry.ts:124`). [[lat.md/tool-catalog#Info, compliance, and systems]]

## What is broken or missing for an AI agent

- `buildObservation` (`src/farmbench/engine/observe.ts:1179`) has no advice/rumour field. An agent relying on the canonical observation never sees that an advice channel exists, what it costs, or what accuracy to expect.
- `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:18-365`) lists `contract_sale`, `negotiation`, `market_rhythm`, `hedge_futures` and many sale levers, but no advice-/rumour-sale entry. There is no `enablingTool` linking a signal to an action.
- Rumours are call-order-dependent: only `get_observation` injects them (`observe.ts:275`); `buildObservation`, `cachedObservation` and `buildBriefing` do not, and reflection filters `get_observation` out of the tool set. [[lat.md/tools#Observations]]

## How to fix

Add a bounded `informationSignals` slice to `Observation` (source id, accuracy, bias, lag, conflict, last read day) and inject seeded rumours inside `buildObservation` rather than only in one tool; add an `advice_sale` opportunity with `tool:'sell_spot'` and `requires:'a stored signal and a saleable lot'`. [[lat.md/tool-domains#Tool domains]]

## Evidence

- `src/farmbench/tools/registry/info-advice.ts:44-48,67`; `src/farmbench/tools/registry/observe.ts:264-280`; `src/farmbench/tools/registry/info-value.ts:68-123`; `src/farmbench/tools/registry.ts:122,124`.
- `src/farmbench/engine/observe.ts:1179`; `src/farmbench/engine/profit-opportunities.ts:18-365` (opportunity list has no advice entry).
- Probe unavailable (EIO); source-verified only.
