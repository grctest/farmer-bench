# Stage 5 — Error reconstruction

**Question:** can a published absolute error plus a known realized value solve for the hidden truth, making the withholding cosmetic?

## What works

- From a *single* read's `value` and `errorBand`, no. `value = truth*(1+bias) + noise*spread*|truth|` (`info-network.ts:442–446`) and `errorBand = ceil((|bias|+spread)*max(1,|value|)*1.5*fidelity*4)/4` (`info-network.ts:453–458`) are both functions of the published `value`, published `accuracy`/`bias` and published fidelity. The band adds no information about `truth`; solving still leaves the unknown noise draw. `lat.md/information-programs.md#Advice and rumours` is correct *for one read*: `value ± errorBand` cannot recover truth.

## What is broken (F2 — CRITICAL, the central lens violation)

The noise draw is not independent per topic/subject:

- `src/farmbench/tools/registry/info-advice.ts:581–597` draws it as
  `uniform(seed, 'advice', state.clock.day, rngPhaseCoordinate(yearIndex, phase, 'advice', source.id), 0)`.
- `src/farmbench/core/rng.ts#rngPhaseCoordinate` (`rng.ts:110–123`) returns `JSON.stringify([yearIndex, phase, entityType, entityId])` — it encodes **year, phase, "advice" and source id only**. Topic and subject are absent and the draw index is the constant `0`. `uniform`/`drawUniform` (`rng.ts:99–107`, `209–260`) is a pure function of those coordinates, so every topic read from source *S* in the same day/phase reuses the identical draw `d` (and therefore identical normalized `u = 2d - 1`). The dedupe key is source/topic/subject/day (`info-advice.ts:473–487`), so distinct topics from the same source in the same phase/day are explicitly allowed.

An exact anchor is published for some of those topics:

- `weatherAdviceGround` (`info-advice.ts:104–153`) sets `truth = forecast.point.tMinC` for `weather`/`cold`/`frost`, and `publishedForecast` (`info-advice.ts:187–211`) leaves `point` intact; the response publishes `forecast` (`info-advice.ts:799`) and `minTempC` (`info-advice.ts:623–625`) — the exact truth input. `storm` publishes its exact 0/1 truth (`info-advice.ts:110–121`, `795`). Price/basis/HTA/options truths are likewise derivable from public market state (`market-advice.ts#adviceTopicTruth`, `232–311`).

Reconstruction procedure (all inputs published by the tool):

1. Read topic A (`weather`) from source S in phase P. Anchor `truth_A = forecast.point.tMinC`.
2. Recover the shared draw from the published `value_A`, `accuracy`, `bias`, `observationFidelity = f_A`, `lagDays` (staleness `1 + lagDays*0.15`, `info-advice.ts:580`):
   `u = (value_A/truth_A - 1 - bias) / (f_A * staleness_A * spread)` with `spread = 1 - accuracy`.
3. Read topic B (`heat`, `yield`, `basis`, ...) from the **same** S in the same day/phase. Its `f_B`, `lagDays_B`, `accuracy`, `bias` are published.
4. Solve the concealed truth: `truth_B = value_B / (1 + bias + u * f_B * staleness_B * spread_B)` (handling the `|truth|` sign term for negative values), accurate to the two-decimal rounding of `value_B`.

This recovers hidden engine state such as `dailyWeather(...).tMaxC` (`info-advice.ts:122–127`) or the farm-wide yield truth `sum(cumulativeQuality * acres)` (`market-advice.ts:244–252`) — exactly the values the docs say paid advice must not reveal for free. The withholding at `adviceObservation` is cosmetic once a second same-source topic is read.

Note: `PendingAdviceRequest` stores the realized `noise` in state (`market-advice.ts:112–113`, `341`), but the observation redacts it (`observe.ts:4205–4218`) and no tool response echoes it — so the leak is algebraic via the shared coordinate, not a direct field dump.

## Evidence / live-caller chain

- `info-advice.ts:581–597` (noise draw) → `core/rng.ts#rngPhaseCoordinate` → `core/rng.ts#drawUniform`; `info-advice.ts#weatherAdviceGround` → `#publishedForecast` → response `forecast` field; `info-network.ts#adviceObservation` formula. `market-advice.ts#adviceTopicTruth` supplies concealed truths. All source-verified.
- No fixed-seed dispatcher probe was run; the algebra is deterministic from the cited expressions.
