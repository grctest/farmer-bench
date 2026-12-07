# Findings and fixes — summer heat-spike farmer

Counts: 0 Critical, 0 High, 0 Medium, 4 Low.

The prompt's central suspicion (spike probability used only to publish a notice) is **not
current**: the seeded draw mutates `tMaxC`/`tMinC` before crop, livestock and labour consumers
read them. The remaining items are documentation and constant-hygiene issues.

---

## F79-1 — Low — `HEAT_SPIKE_PROBABILITY` is not exported; the published band duplicates magic numbers

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/weather.ts:218` (`const HEAT_SPIKE_PROBABILITY = 0.05`,
  no `export`); `src/farmbench/engine/observe-views.ts:472-474` (`5`, `5`, `9`).
- Why: the prompt and lat docs cite `weather.ts#HEAT_SPIKE_PROBABILITY`, but it is private, and
  the agent-facing band is a separate copy. If the draw changes, the published probability can
  silently disagree.
- Exact fix: `export const HEAT_SPIKE_PROBABILITY = 0.05;` plus exported band constants, and
  import them into `observe-views.ts` instead of literals.
- Positive regression: changing the constant updates both the draw and the published band.
- Negative regression: no behavior change while values are equal.

---

## F79-2 — Low — `yield.ts#floweringHeatYieldFactor` citation drifts; owner is `timing-curves.ts`

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` (`:699`),
  imported at `src/farmbench/engine/agronomy.ts:132`, called `:1804`.
- Why: there is no `floweringHeatYieldFactor` in `yield.ts`; an auditor following the prompt's
  file would conclude the symbol is missing.
- Exact fix: update the prompt/lat citation to `timing-curves.ts#floweringHeatYieldFactor`.

---

## F79-3 — Low — Heat-spike draw and uplift are duplicated in two regime functions

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/weather.ts#applyClimateRegime` (`:1355-1372`) and
  `#applyClimateRegimeState` (`:1890-1907`).
- Why: identical bernoulli/uniform draws and uplift live in two places. The resolver applies
  exactly one today (`weather.ts:1962-1977`), so there is no current double count, but chaining
  them would apply the spike twice.
- Exact fix: extract `applyHeatSpike(weather, seed)` and call it once from each function (or
  once in the resolver).
- Positive regression: both paths yield the same spiked temperature as today.
- Negative regression: applying both functions in sequence still adds the uplift exactly once.

---

## F79-4 — Low — No explicit heat-spike marker in the forecast; the agent must infer it from temperature

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/weather.ts#forecastWeather` (`:553-638`),
  `observe-views.ts:751-759`.
- Why: the forecast resolves the spiked truth, but nothing labels a day as a spike; the readout
  is only a climatological band. An agent can see a hot day but not that it is the seeded
  spike event.
- Exact fix: when `tMaxC - climatologicalNormal >= HEAT_SPIKE_PUBLISHED_MIN_UPLIFT_C`, add
  `heatSpikeProbable: true` (and the band) to the forecast readout.
- Positive regression: a spike day is flagged.
- Negative regression: an ordinary hot day below the uplift is not flagged.
