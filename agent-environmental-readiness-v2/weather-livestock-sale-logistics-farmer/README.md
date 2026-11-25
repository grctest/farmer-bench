# Weather-livestock-sale-logistics farmer — agentic readiness audit (v2)

## Verdict

**Partially ready.** The missed-pickup mechanic is now reachable from the sale tool itself: `sellLivestockProduct` accepts `schedulePickup`/`pickupDay`, the provider-facing schema can express them, and severe rain can force a miss with a real receivable cut. The core remaining gap is **perception and heat reachability** — pickup risk in observation is a backward-looking miss count rather than a forward weather forecast, heat-forced misses are unreachable on seed 1, and no fixed-seed sale-logistics driver proves the strategy pays.

## Lens and scope

A fixed-seed (`--seed 1`) 365-day season through public tools: time animal sales to processor pickups, watch heavy rain/extreme heat for missed pickups, and account for delay and discount before confirming a sale. Ration, breeding, health programmes and crop marketing are out of scope. No live model provider invoked. Design intent: `lat.md/events-markets.md#Events`, `lat.md/marketing-channels.md`, `lat.md/weather.md`, `lat.md/tool-catalog.md#Markets and logistics`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/livestock-systems.md#Movement, processing, and reportables`, `lat.md/tools.md`, `lat.md/simulation.md`, root `README.md`.

## Stage documents

| Stage | File | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Forecast, sale-ready products and schedule deadline readable; no forward pickup-risk view. |
| 2. Pickup outcome | [stage-2-pickup-outcome.md](stage-2-pickup-outcome.md) | Seeded weather miss is live; rain forced misses reachable, heat ≥38 °C not on seed 1. |
| 3. Delays | [stage-3-delays.md](stage-3-delays.md) | Missed pickup reschedules +3 days and settles later; pickup day now agent-selectable. |
| 4. Discounts | [stage-4-discounts.md](stage-4-discounts.md) | Real 10–20 %/15 % cut posts to the receivable; invisible before commitment. |
| 5. Sale execution | [stage-5-sale-execution.md](stage-5-sale-execution.md) | `sell_product` settles inventory/cash and can schedule a pickup; two processor paths coexist. |
| 6. Observation | [stage-6-observation.md](stage-6-observation.md) | Miss notices and a historical pickup-risk flag exist; no pre-sale weather/discount signal. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Discounts reach cash but no logistics driver and processor reputation is cosmetic. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes. |

## Key source symbols

- `src/farmbench/engine/livestock-health.ts#processorPickupOutcome` (:279-345).
- `src/farmbench/engine/livestock.ts` caller (:604-634), reputation hit (:652-659).
- `src/farmbench/engine/weather.ts#dailyWeather` (:103-148), `MAX_DAILY_PRECIP_MM = 150` (:180).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (:148-728, pickup at :244-256, :814-956).
- `src/farmbench/engine/observe.ts#buildObservation` (:667), `tools/registry/foundation.ts:473`.
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.

## What works

`sell_product` can schedule a processor pickup on an agent-chosen day; severe rain (≥28 mm) forces a miss; missed pickups cut the receivable, reschedule +3 days, emit a notice and dock processor standing.

## What is broken

Pickup risk is a historical miss count, not a forecast-linked risk; heat ≥38 °C is unreachable on seed 1 (max 32.8 °C observed by probe); discounts are invisible pre-sale; `PROCESSOR_PICKUP_MISSED` has no enabling tool; processor reputation is not used by livestock sale pricing; no sale-logistics driver.
