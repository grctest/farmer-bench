# Stage 2 — Pickup outcome

The pivotal question: does heavy rain or extreme heat actually force a processor pickup to be missed? **Partly.** `processorPickupOutcome` is real, is wired to real daily weather, and returns a structured miss with a reason and penalty — but weather only *nudges* a 3% baseline miss to 5% and never forces one, and the extreme-heat trigger at 35 °C cannot fire in the default neutral climate regime. [[lat.md/weather#Daily weather]] [[lat.md/livestock-systems#Livestock systems#Movement, processing, and reportables]]

## What works

- `processorPickupOutcome` (`src/farmbench/engine/livestock-health.ts#processorPickupOutcome:272-317`) is a pure, seed-addressed draw on the `livestock` stream keyed by `day`, `yearIndex`, `phase`, and `itemId` (`:291-302`). It returns `{missed, reason, penaltyPct}` with reasons `OK | WELFARE_REFUSAL | WEATHER | CAPACITY` (`:283`).
- Weather genuinely reaches it: the Night livestock pass builds `runWx = weatherForRunDay({seed, climate, yearIndex, day})` (`src/farmbench/engine/livestock.ts:334-339`) and passes `{precipMm, tMaxC}` into the outcome (`:523,544-552`). `dailyWeather` supplies those values from seeded normals (`weather.ts#dailyWeather:103-148`) and `applyClimateRegime` adjusts them (`:608-650`).
- The outcome is called for every `scheduled` item of `kind:'processing'` due that exact night (`livestock.ts:526-553`); welfare is derived from the live herds' `healthPct` (`:535-543`), gating refusal below `PROCESSOR_WELFARE_MINIMUM = 50` (`livestock-health.ts:269`).

## What is broken or missing for an AI agent

- **Weather never forces a miss.** Base `missProbability = 0.03` (`livestock-health.ts:287`); bad welfare adds `0.04` (`:288`) and weather risk adds only `0.02` (`:289-290`). A dry, cool, healthy pickup still misses 3% of the time, and a stormy/hot one only 5% (7%→9% with poor welfare). The persona's "watch heavy rain and extreme heat for missed pickups" cannot change the outcome deterministically.
- **Heat trigger unreachable in the default regime.** `weatherRisk` requires `precipMm > 10 || tMaxC >= 35` (`livestock-health.ts:289`). Rain >10 mm/day is reachable only near the summer peak (daily ceiling ≈10.1–12.0 mm in May–July, ≈17 mm in the wet regime; `weather.ts:72-89,121-126,624-628`). But neutral `tMaxC` maxes near 34.9 °C (July normal 30 + persistent offset ≤3.87 + daily noise ≤1; `weather.ts:119,878-900`), so ≥35 °C can only occur under the `heat` (+4) or `drought` (+2) regimes (`:630-634,618-622`), which are seed/year-deterministic (`climateRegimeForYear`). Under `standard`/neutral runs the heat branch is effectively dead.
- **Reason attribution is misleading.** If welfare <50 and weather is bad, the reason is always `WELFARE_REFUSAL` (`:306-311`), so the penalty is attributed to welfare even when rain/heat contributed; the agent cannot tell which lever to pull.
- **The persona's sale tool never reaches this code.** `sellLivestockProduct` and its `sell_product` wrapper create no `kind:'processing'` scheduled item, so the outcome is never evaluated for a spot sale (F-01).

## How to fix

- Make weather materially consequential: raise the weather contribution (e.g. scale miss probability with mm above 10 and °C above 35, cap at a documented ceiling) and/or make a severe event force a miss above a published threshold, so timing around rain/heat actually pays.
- Lower/contextualize the heat trigger or make it reachable in neutral regimes (e.g. use a heat-index band), and document the regime dependency.
- Preserve separate reasons when multiple risk factors apply (e.g. return a reasons array) so the agent learns why a pickup was missed.
- Route the section-4 sale through a scheduled pickup (F-01) so these mechanics are on the documented path.

## Evidence

Source-verified: `livestock-health.ts:269,272-317`; `livestock.ts:334-339,523-552`; `weather.ts:72-126,608-650,878-900`; `tick.ts:18-35`; `systems.ts:165-176`. Runtime seeded probe unavailable (environment EIO), see folder README.
