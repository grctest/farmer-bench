# Stage 6 — Observation

Do pickup-risk and discount signals surface in time to change the sale decision? **No.** The agent sees a generic schedule deadline and, after the fact, a `PROCESSOR_PICKUP_MISSED` notice, but nothing previews the miss probability, the weather link, the pending discount, or an enabling tool to reschedule before settlement. [[lat.md/tools#Agent tools#Observations]] [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## What works

- `buildObservation` projects every `state.scheduled` item (including processing pickups) as a deadline with `kind`, `dueYearIndex`, `dueDay`, `daysUntil`, and `amountCents` (`src/farmbench/engine/observe.ts#scheduledDeadline:1656-1671`, assembled at `:975-983`), so the pickup date and expected payout are visible within the near-term horizon.
- `dueYesterday` reports scheduled items that settled the previous day with their `amountCents` (`:1598-1623`), giving an auditable after-the-fact view of the collected (possibly discounted) amount.
- The `PROCESSOR_PICKUP_MISSED` notice (reason + penalty in its message; `livestock.ts:561-568`) flows into `Observation.notices`, and processor standing is published in the reputation view (`observe.ts:1138-1146,518-519`).
- `get_weather_forecast` (`tools/registry/observe.ts:412-418`) provides the raw forward weather the agent needs to reason about risk.

## What is broken or missing for an AI agent

- **No pickup-risk field.** There is no `missProbability`, `weatherRisk`, `expectedDiscountPct`, or enabling tool attached to the processing deadline. The agent must infer risk by mentally joining two unrelated reads (forecast + deadline), which `buildObservation`'s alert assembly (`observe.ts:930-970`, ~30 domain sources) does not do — none is processor-weather or pickup-related.
- **No pre-sale discount signal.** `amountCents` is the *pre-miss* receivable; the 10%/15% cut is only applied silently at Night and reflected in `dueYesterday` after settlement. The agent cannot see that a booked pickup is about to lose value.
- **The notice is after the fact and the standing hit is cosmetic.** By the time `PROCESSOR_PICKUP_MISSED` appears, sale terms were already cut and payment delayed; the standing change is shown but never gates or reprices a later sale (no sale path reads `state.reputation.counterparties.processor`).
- **No enabling tool is named.** Proposed work orders get activation hints in observation (`observe.ts:900-920`), but a weather-risky pickup gets no `reschedule_processing_pickup` or `send_to_processing` hint, so a text-only agent has no recovery path.
- **The section-4 sale path has nothing to observe.** Because `sellLivestockProduct` creates no scheduled item, the agent using the documented tool sees no pickup deadline at all.

## How to fix

- Add `pickupRisk` to `Observation` (per scheduled processing item): `missProbability`, `weatherRisk` (with the driving precip/tMax), `projectedPayoutCents`, `expectedDelayDays`, `enablingTool: 'reschedule_processing_pickup'`.
- Add a `processorAlerts()`/`pickupAlerts()` source to `buildObservation` that fires on a forecast `>10 mm` rain or `≥35 °C` heat within the pickup window, before the Night roll.
- Make `get_processor_queue` echo the pending `amountCents` and risk for each queued slot, and include the standing hit in the notice with its (once implemented) price consequence.
- Ensure the section-4 sale creates a scheduled item so all of the above applies to the documented tool (F-01).

## Evidence

Source-verified: `observe.ts:930-970,975-983,1138-1146,1598-1623,1656-1671`; `livestock.ts:561-568,592-599`; `tools/registry/observe.ts:412-418`. Runtime probe unavailable (environment EIO), see folder README.
