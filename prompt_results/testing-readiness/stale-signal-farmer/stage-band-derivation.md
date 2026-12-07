# Stage: published band derivation

`adviceObservation` must derive its band from published source parameters and
the reported magnitude, never from the hidden noise draw. Docs:
`lat.md/information-programs.md#Advice and rumours`,
`lat.md/providers.md#Fidelity and perturbation`,
`lat.md/validity.md#Exploits, metamorphic, and counterfactual`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | band published on every read (`AdviceObservation.errorBand`) |
| Reachable | pass | `get_advice` `/` delivered signal |
| Executed | pass | `adviceObservation` (`src/farmbench/engine/info-network.ts:431`) |
| Effective | pass | bound uses `bias`, `spread`, `abs(rounded)`, `1.5`, `fidelity` (`:455-460`) |
| Observable/recoverable | pass | `value ± errorBand` returned (`market-advice.ts:502`) |
| Settled/durable | pass | band stored on delivered signal (`advanceAdviceNight`) |
| Repeatable/economical | pass | no formula term reads `noise` |

## Per-stage trace

- Value: `truth*(1+bias) + noise*spread*|truth|` (`info-network.ts:446-447`).
- Band: `(bias + spread) * max(1,|rounded|) * 1.5 * fidelity`, rounded up to
  0.25 (`:455-460`). `noise` is absent from this expression.
- Fidelity: clamped to `[0.15, 1]` (`:451-454`).
- Documentation states the band is *not* a guaranteed upper bound
  (`:392-404`), so a large draw may exceed it; that asymmetry is intentional
  and prevents solving for truth.

## Evidence class

source-verified. Runtime "not re-probed".

## Notes

Algebraically, `truth = (value - noise*spread*|truth|)/(1+bias)`. The agent
knows neither `noise` nor the exact `truth`, and the band excludes `noise`, so
solving `value ± errorBand` yields an interval, not the concealed value. No
exact recovery path was found.
