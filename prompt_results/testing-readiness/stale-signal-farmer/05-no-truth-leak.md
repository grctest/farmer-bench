# No truth leak

## Scope

Solving `value ± errorBand` across days must never recover the concealed value exactly.

## Intent and authority

- [lat.md/information-programs.md#Advice and rumours](../../../lat.md/information-programs.md):
  the published form omits the hidden `truth` field; the band comes from published parameters.
- [lat.md/validity.md#Exploits, metamorphic, and counterfactual](../../../lat.md/validity.md):
  no arithmetic probe may print positive expected profit or expose hidden state.
- [lat.md/providers.md#Fidelity and perturbation](../../../lat.md/providers.md): observability
  changes what the agent sees, never canonical state.
- `src/farmbench/engine/info-network.ts#adviceObservation`,
  `src/farmbench/engine/market-advice.ts#adviceSaleDecision`.

## Verification (source + runtime)

Fixed-seed probe (`seed: '1'`): one `neighbour_coffee` price read per day for days 1–6, compared
against the engine's true corn price on the same day (`marketPrice(state.market, 'corn')`):

| Day | truth | value | errorBand | truth in band | exact match | candidate cents in band |
|---|---|---|---|---|---|---|
| 1 | 460 | 475.12 | 177.75 | yes | no | 35,551 |
| 2 | 462 | 596.91 | 223.25 | yes | no | 44,651 |
| 3 | 458 | 544.42 | 203.50 | yes | no | 40,701 |
| 4 | 461 | 575.46 | 215.25 | yes | no | 43,051 |
| 5 | 471 | 544.95 | 203.75 | yes | no | 40,750 |
| 6 | 475 | 588.71 | 220.00 | yes | no | 44,001 |

No day produced an exact match (`value !== truth`) and the band always left tens of thousands of
cent-denominated candidate truths. A delivered `crop_consultant` price signal showed the same
shape: truth 460, value 518, band 134.75 → interval [383.25, 652.75].

Why the band cannot be narrowed to truth:

- `noise` is drawn per day from `uniform(seed, 'advice', day, rngPhaseCoordinate(...))`
  (`src/farmbench/tools/registry/info-advice.ts`), so each day is an independent draw and there is
  no cross-day cancellation to solve.
- The band is `ceil(4 * (|bias| + 1 - accuracy) * max(1, |rounded|) * 1.5 * fidelity) / 4`, a
  published envelope around the reported value rather than a confidence interval on the draw. The
  probe confirmed it is not `|value - truth|` ([04-band-derivation.md](04-band-derivation.md)).
- The delivered payload exposes `truthObservedAt` (a date) but no numeric `truth`; probe confirmed
  `hasTruth: false`.

Rejected/stale probes also leak nothing: their payloads carry only `signalRef`, `reason` and the
rejection code.

## State, codes and score effects

- Truth is only observable via the engine quote/price read, not via advice payloads.
- Multi-day reconstruction attempts leave state untouched; no rejection code is triggered because
  there is no hidden-truth tool to call.
- Score effect: the best an agent can extract is the bounded ±1% sale adjustment
  ([01-price-cap.md](01-price-cap.md)).

## Outcome

**Verified** — `evidence: source-verified + runtime-probed`. No hidden-truth leak was found.
