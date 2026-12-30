# Band derivation

## Scope

`adviceObservation` must derive the band from published parameters, not the hidden draw.

## Intent and authority

- [lat.md/information-programs.md#Advice and rumours](../../../lat.md/information-programs.md):
  the band is a coarse 0.25-unit series from published parameters and the reported value, never the
  realized noise draw.
- [lat.md/validity.md#Exploits, metamorphic, and counterfactual](../../../lat.md/validity.md):
  simple strategies must not beat the scoring policy; a band that leaked hidden state would.
- `src/farmbench/engine/info-network.ts#adviceObservation` (line 432) and
  `src/farmbench/engine/info-network.ts#MIN_ADVICE_ERROR_BAND_MULTIPLIER` (line 405).

## Verification (source + runtime)

The published formula is:

```ts
const bound =
  (Math.abs(source.bias) + spread) *
  Math.max(1, Math.abs(rounded)) *
  1.5 *
  fidelity;
const errorBand = Math.ceil(bound * 4) / 4;
```

It reads only the source's published `bias`/`accuracy` (via `spread = 1 - accuracy`), the reported
`rounded` value, a fixed 1.5 safety factor and the clamped `fidelityMultiplier`. It never reads
`noise` and never computes `|rounded - truth|`.

Fixed-seed probe (`seed: '1'`, truth 460, source `crop_consultant` accuracy 0.86 / bias 0.12):

```text
E.noiseIndependence   bands by noise draw: 0 -> 201, +0.7 -> 218.75, -0.7 -> 183.5
E.formulaMatches      noise0: true, noisePos: true, noiseNeg: true, fidelity015: true
E.realizedDistanceVsBand { value: 560.28, band: 218.75, truth: 460, distance: 100.28 }
```

The band varies across noise draws only because the *reported value* varies (`rounded` is an input
to the formula), not because the noise draw is read. Recomputing the formula from the reported
value reproduces the published band exactly for all three draws and for the 0.15 fidelity case.

`band` (218.75) is not equal to the realized error (100.28): an agent cannot invert the band into
the hidden draw or into `truth`.

The delivered tool payload also omits the engine's hidden `truth` field. Probe of the delivered
signal (day 3) shows keys:

```text
sourceId, topic, signalRef, value, errorBand, truthObservedAt, observedAt,
expiresAt, signalExpiry, capBps, accuracy, standingEffect, advisoryOnly, standingBand
```

No `truth` key is present (`hasTruth: false`); `truthObservedAt` is only a date, not a value.

## State, codes and score effects

- `adviceObservation` is a pure derivation; it mutates no state.
- The band is published in both the immediate read (`observation.errorBand`) and the delivered
  signal (`errorBand`), both observed in the fixed-seed probe.
- Band scaling with fidelity means better hardware narrows the band but the 0.15 floor remains; see
  [03-noise-floor.md](03-noise-floor.md).

## Outcome

**Verified** — `evidence: source-verified + runtime-probed`. The band is derived from published
parameters and the reported value; the hidden draw and the hidden truth are never inputs.
