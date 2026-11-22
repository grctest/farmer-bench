# Stage 1 — Orientation

The agent needs to see the weather outlook, which animals/products are sale-ready, the processor pickup schedule, and channel terms, and to judge pickup risk before committing. The read surface is partly healthy — forecast, product inventory, processor queue, and schedule deadlines are live — but there is **no pickup-risk or discount view** and the "channel terms" for animals are not expressed on the sale tool. [[lat.md/events-markets#Markets and prices]] [[lat.md/marketing-channels#Marketing channels]] [[lat.md/weather#Forecasts]]

## What works

- `get_weather_forecast` is registered (`src/farmbench/tools/registry/observe.ts:412-418`, phase `*`), returning up to seven days of daily `tMaxC`/`precipMm` forecasts with central-80% confidence bands (`forecastWeatherWithConfidence`, `weather.ts:296-309`). A forward-looking rain/heat signal therefore exists for the agent to read.
- Sale-ready inventory is readable: `sellLivestockProduct` filters lots by `productId`/`unit` (`registry-livestock-sales.ts:217-223`), and live animals by species/head through `send_to_processing` (`markets.ts:1378-1396`). Catalog livestock products (`eggs`, `milk`, `wool`, `lamb`, `pork`, `beef-calf`, `cull-cow`, `graded-carcass`, `meat-chicken`) are resolved in `speciesForLivestockProduct` (`registry-livestock-sales.ts#speciesForLivestockProduct:61-83`); `process_livestock` mints the saleable lots (`registry/animal-care.ts:791`).
- The processor pickup schedule is observable: `buildObservation` projects each `state.scheduled` item as a deadline with `kind`, `dueDay`, `daysUntil`, and `amountCents` (`src/farmbench/engine/observe.ts#scheduledDeadline:1656-1671`, assembled at `:975-983`). `get_processor_queue` (`markets.ts:1638-1646`) and `manage_livestock action=processor_queue` (`registry-livestock-depth.ts#manageProcessorQueue:61-95`) expose remaining daily slot capacity (default cap 500 head, `livestock-processing.ts:24`).
- `get_observation` publishes notices, including the after-the-fact `PROCESSOR_PICKUP_MISSED` notice ([[lat.md/tools#Agent tools#Observations]]).

## What is broken or missing for an AI agent

- **No pickup-risk signal.** Nothing combines the forecast with `processorPickupOutcome`'s miss probability; the agent sees the forecast and the schedule separately but cannot see "this pickup is likely to be missed." `buildObservation` has no weather-derived alert source tied to scheduled processing items (`observe.ts:930-970` alerts list has no processor-weather entry).
- **No "channel terms" for animal sales.** `sellLivestockProduct` reads `channel` only for `honey_extracted` (spot/auction gate, `registry-livestock-sales.ts:175-212`); for every meat/animal product `saleChannel` is forced to `''` (`:212`). The processor channel choice, delivery window, and discount terms described in [[lat.md/marketing-channels]] are not selectable on the animal sale path.
- **No weight signal on the public surface.** Pricing weight is state-derived `herd.avgWeightKg` (`markets.ts:1463-1472`), and a weigh session (`herd-work`) is the only way to update it. A native caller cannot send a weight argument (see [stage-5](stage-5-sale-execution.md) and F-05).
- **The section-4 sale tool offers no pickup to schedule at all.** `sellLivestockProduct` never adds a `state.scheduled` processing item, so an agent that orients on the documented sale tool has no pickup to watch.

## How to fix

- Add a `pickupAlerts()` / `pickupRisk` field to `buildObservation` that, for each due `kind:'processing'` item, joins `get_weather_forecast` with the `processorPickupOutcome` miss rule and exposes `missProbability`, `weatherRisk`, and `expectedDiscountPct` before settlement.
- Surface `channel`/`deliveryWindow` and state-derived `avgWeightKg` in `sell_product` and `send_to_processing` result data so the terms are visible.
- Point the persona documentation at `send_to_processing` as the pickup-bearing sale path, or make `sellLivestockProduct` create a scheduled pickup (see F-01).

## Evidence

Source-verified: `tools/registry/observe.ts:412-418`; `weather.ts:296-309`; `registry-livestock-sales.ts:61-83,175-223`; `observe.ts:975-983,930-970,1656-1671`; `markets.ts:1378-1396,1638-1646`; `registry-livestock-depth.ts:61-95`; `livestock-processing.ts:24`. Runtime probe unavailable (environment EIO), see folder README.
