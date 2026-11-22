# Stage 1 — Orientation

Before any sale, the agent needs to discover which advice sources exist, what they cost, and what the information network currently knows. This stage is genuinely reachable: `get_advice` with no source returns the eight-source catalogue with published accuracy, bias, lag and conflict flags, and `get_info_network` returns the information snapshot. What is missing is an orientation view that connects a signal to a sellable lot or sale opportunity — the agent can see the information world and the farm world, but nothing links them.

## What works

- `get_advice` is registered at `src/farmbench/tools/registry/info-advice.ts:37-43` with `phase:'*'` and, when called with no `source`, returns `sources` built directly from `PUBLISHED_ADVICE_SOURCES` with `id`, `kind`, `accuracy`, `bias`, `costCents`, `lagDays`, `ownerHours`, `conflictOfInterest` and `coveredBySubscription` (`info-advice.ts:60-89`). [[lat.md/information-programs#Advice and rumours]]
- `get_info_network` is a live read tool (`src/farmbench/tools/registry/observe.ts:1200-1214`) returning `informationNetworkSnapshot` (`src/farmbench/tools/registry/info-economy.ts:126-140`): `rumours`, `knowledgeFlags`, `adviceVisits`, sensors, subscriptions, scouting and forecast state. Its catalogue also publishes `events`, `adviceSources`, sensors and subscriptions (`info-economy.ts:116-124`).
- `get_market_prices`, `get_market_offers` and `get_standing` are phase-safe reads (`src/farmbench/tools/registry/observe.ts:743,1321,1120`); `get_market_offers` derives spot prices from the live market and a forward price from `forwardOfferPriceCents` (`observe.ts:1340-1351`). Buyer terms and reputation are therefore observable before a sale. [[lat.md/events-markets#Markets and prices]] [[lat.md/community-welfare#Counterparty reputation]]
- `buildObservation` publishes cash, fields, work orders, notices, alerts, deadlines, `pendingInputs` and a bounded opportunity list (`src/farmbench/engine/observe.ts:667-680,1208-1240`). [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **No signal-to-sale readiness view.** The observation's opportunity catalog (`src/farmbench/engine/profit-opportunities.ts:18-305,526`) has `contract_sale`, `negotiation` and `market_rhythm`, but no `sell_on_advice` / price-signal entry, and `buildObservation` projects only four opportunities (`observe.ts:1215-1222`). An agent that just bought a signal is not told what sale tool consumes it.
- **Published quality fields are not the ones used.** The source-quality helpers `adviceBiasScore`, `adviceConflictDiscount` and `adviceQualityMultiplier` (`src/farmbench/engine/info-network.ts:320-347`) have no production caller; the live `get_advice` fidelity path uses only sensor and subscription multipliers (`info-advice.ts:157-165`). The advertised conflict score is displayed but never applied to the read.
- **Rumours are not in the generic observation.** `buildObservation`, `cachedObservation` and `buildBriefing` (`observe.ts:89-108,667,1375-1379`) never inject rumours; they are attached only inside the `get_observation` tool response (`src/farmbench/tools/registry/observe.ts:266-270`), and that tool is filtered out in the reflection phase (`src/farmbench/runner/dispatcher.ts:486-496`).
- Accuracy/bias provenance is thin: the source table comment calls the values "provisional and unverified" (`info-network.ts:44-45`) and no `info`/`advice` calibration band checks realized error (`src/farmbench/validity/calibration.ts:227-240,309-732`). [[lat.md/validity#Calibration and performance]]

## How to fix

1. Add an `advice_sale` entry to `visibleProfitOpportunities` (`profit-opportunities.ts:18-305`) with `tool: 'sell_spot'`, `label: 'Sell using the latest price advice'` and `requires: 'a stored advice signal and a saleable lot'`, and raise or prioritize the four-item slice in `buildObservation` (`observe.ts:1215-1222`) so it appears when a signal exists.
2. Route `get_advice` fidelity through `adviceQualityMultiplier(source.id)` (`info-network.ts:339`) so a conflicted/biased source actually widens the observation band, and surface that multiplier in `data.observationFidelity` (`info-advice.ts:249`).
3. Attach `rumours` in `buildObservation` (`observe.ts:667`) rather than only in the tool handler, so every observation consumer — including reflection — sees the same briefing.
4. Add a calibration band for advice accuracy/rumour reliability under `CALIBRATION_BANDS` (`calibration.ts:309-732`) and assert realized directional error on a fixed seed.

## Evidence

Source-verified: `info-advice.ts:37-43,60-89,157-165`; `observe.ts:1200-1214` (reg-observe), `info-economy.ts:116-140`; `observe.ts:89-108,667-680,1208-1240,1375-1379`; `profit-opportunities.ts:18-305,526`; `dispatcher.ts:486-496`; `info-network.ts:44-45,320-347`; `calibration.ts:227-240,309-732`. Runtime dispatcher probe unavailable (environment EIO), see folder README and F-13.
