# Prompt: The weather-livestock-sale-logistics farmer

Audit report for `prompts/environmental-prompts/29-weather-livestock-sale-logistics-farmer.md`.
Re-derived from current source and fixed-seed engine/dispatcher probes on 2026-12-28.

## Verdict

**Partial — the weather → missed pickup → delay/discount → settlement loop is live and
consequential, but pickup risk is not consistently observable ahead of the sale and
there is no way to act on it before the truck rolls.**

What works end to end:

- `dailyWeather` rain and heat feed `processorPickupRisk` / `processorPickupOutcome`.
  Miss is **forced** at ≥ 28 mm rain or ≥ 35 °C; otherwise probability rises from a 3%
  base by weather severity (`PICKUP_WEATHER_MISS_PROBABILITY = 0.25`).
- A missed pickup on the Night tick reschedules the delivery +3 days and cuts the
  receivable 10–20% (or 15% on a welfare refusal), first miss only.
- `sellLivestockProduct` (via `sell_product`) and `send_to_processing` book a
  `kind: 'processing'` receivable; the Night system settles the reduced amount and
  writes the cut off to `losses` once per miss key, and records the herd pickup history.

What is broken or missing for an agent:

- **Observation leaks future weather** — `buildObservation` → `projectHerdBlocks`
  prices `processorPickupRisk` from `weatherForStateRead` at the *future due day*
  (actual truth), not a forecast. An agent can read the exact future pickup risk for a
  pickup 100+ days out.
- **`get_herd_status` silently returns a false all-clear beyond 7 days** — it calls
  `forecastWeatherWithConfidence` with the full horizon; the engine rejects
  `horizonDays > 7`, the `catch` swallows it, and the tool returns
  `riskBand: 'low', missProbability: 0`. The default pickup is 14 days out, so the
  advertised risk is zero for most real pickups (and for any pickup that crosses the
  year boundary).
- **No pre-emptive reschedule/cancel** of a booked pickup exists; the only weather
  response is to have scheduled the original `pickupDay` correctly.
- **Weather penalty is a payment cut, not a weight/quality discount.** No shrink or
  grade downgrade is attached to a heat/rain delay.
- The mechanics have **no `lat.md` coverage** (no mention of `processorPickup*`,
  `PICKUP_FORCED_*` or `PROCESSOR_PICKUP_MISSED` in `lat.md/`).
- Product pickups book `quantity` with `unit: 'head'` even for non-head products
  (e.g. 120 eggs → `quantity: 120, unit: 'head'`).
- `herdDetailView` whitelist omits `processorPickupRisk`, so the typed `detail`
  sub-object drops the field even though the top-level herd observation carries it.

Stage scorecard: 2 pass, 4 partial, 1 fail (see below). No blockers; the loop runs.

## Stage scorecard

| Stage | Document | Outcome | Evidence class |
|---|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — 7-day forecast and herd pickup due/risk exist; risk is wrong beyond 7 days | source-verified + runtime-probed |
| 2. Pickup outcome | [02-pickup-outcome.md](02-pickup-outcome.md) | Pass — rain/heat force misses; severity lifts probability | source-verified + runtime-probed |
| 3. Delays | [03-delays.md](03-delays.md) | Partial — +3-day reschedule and settlement work; no pre-emptive reschedule/cancel | source-verified + runtime-probed |
| 4. Discounts | [04-discounts.md](04-discounts.md) | Partial — flat payment cut works; no weight/quality discount | source-verified + runtime-probed |
| 5. Sale execution | [05-sale-execution.md](05-sale-execution.md) | Pass — inventory/head mutation and receivable settlement are real (minor unit-tag defect) | source-verified + runtime-probed |
| 6. Observation | [06-observation.md](06-observation.md) | Fail — future-weather lookahead plus 7-day false all-clear | source-verified + runtime-probed |
| 7. Profit | [07-profit.md](07-profit.md) | Partial — real ledger-settled cut, but timing power limited to ~7 days | source-verified + runtime-probed |

## Report contents

- [verification.md](verification.md) — anchor, probe and test ledger
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-orientation.md](01-orientation.md)
- [02-pickup-outcome.md](02-pickup-outcome.md)
- [03-delays.md](03-delays.md)
- [04-discounts.md](04-discounts.md)
- [05-sale-execution.md](05-sale-execution.md)
- [06-observation.md](06-observation.md)
- [07-profit.md](07-profit.md)

## Method and evidence classes

- **source-verified** — the cited file and symbol exist in the current tree and the
  code path was read (anchors in [verification.md](verification.md)).
- **runtime-probed** — executed locally against the engine / dispatcher with fixed
  seeds (`seed1`, `pickup-risk-view`) through the public tool surface:
  - `processorPickupRisk` / `processorPickupOutcome` forced-miss and probability probes.
  - Seed-1 365-day weather sweep (4 forced-miss days, 40 elevated-risk days, mean
    miss probability 0.0466).
  - `send_to_processing` end-to-end missed pickup on day 102 (rain 37.4 mm) →
    rescheduled to day 105, 20% cut, 150c written off.
  - `sell_product` eggs with `channel: 'processor'` (inventory 240 → 120, 3309c
    receivable booked, pickup item scheduled).
  - `get_herd_status` pickup-risk horizon sweep (2/3/5 days → 0.03, 7 days → 0.1325,
    8/10/14 days → 0 with `riskBand: 'low'`) and next-year pickup → 0.
  - `buildObservation` pickup band at a 101-day-out due day matched actual future
    weather (`high`), not a forecast.
  - `bun test` on the three most relevant test files: 30 pass, 4 fail. The four
    failures (`milk sales refuse withdrawal…`, `multi-seed observation fuzzing`,
    `enterprise activation and schema determinism`, `bait…`) are pre-existing and in
    unrelated paths; see [verification.md](verification.md).
- No live model provider was invoked.
- **Not runtime-probed**: a full 1,460-tick dispatcher replay over 365 days (the 1 m
  grid makes each simulated day expensive). The 365-day claim is built from the
  seed-1 weather sweep, the day-102 pickup settlement probe and the pure-function
  probes, not a finished year.

## Baseline docs consulted

`README.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`,
`lat.md/weather.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`,
`lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-plumbing.md`.
