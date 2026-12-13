# Stage: published band derivation

Information path: `errorBand` must be computed from published parameters and
the reported value, never from the realized error, so `value ± errorBand`
cannot be inverted into hidden truth.

Docs: `lat.md/information-programs.md#Advice and rumours`,
`lat.md/validity.md#Exploits, metamorphic, and counterfactual`.

## Source authorities

- `src/farmbench/engine/info-network.ts#adviceObservation` (`:445-484`):
  - `spread = 1 - source.accuracy`
  - `value = truth * (1 + bias) + noise * spread * |truth or 1|`, rounded to 2dp.
  - `fidelity = max(MIN_ADVICE_ERROR_BAND_MULTIPLIER,
    min(1, fidelityMultiplier))`
  - `bound = (|bias| + spread) * max(1, |rounded|) * 1.5 * fidelity`
  - `errorBand = ceil(bound * 4) / 4`
- `src/farmbench/engine/info-network.ts#MIN_ADVICE_ERROR_BAND_MULTIPLIER` =
  `0.15` (`:404`).
- The published shape `AdviceObservation` (`:419-432`) has no `truth` field,
  and `PriceSignal` (`market-advice.ts:71-102`) stores only the observation.

## Verified behavior

- The band formula contains no `|rounded - truth|` term and does not read the
  noise draw directly. It is derived from `bias`, `accuracy`, the reported
  magnitude and the fidelity chain (the docs' "published parameters").
- Caveat, already documented in source and docs: the reported `rounded` value
  is itself a function of the noise draw, so the band is not statistically
  independent of the error; and it is explicitly **not an upper bound** - a
  large draw can exceed it (`info-network.ts:441-443`). That is a disclosure
  limitation, not an algebraic leak: a band that can be too small gives an
  adversary no exact equation for truth.
- The floor is enforced inside `adviceObservation`, so no caller can narrow the
  band below `0.15` even by passing `fidelityMultiplier = 0`.
- `errorBand` is rounded up to quarter units, so even the bucket boundary does
  not disclose the exact bound.
- `adviceSignalView` (`market-advice.ts:697-744`) and the `get_advice` read
  republish `value`/`errorBand` with `standingEffect: 'none'`; no truth field
  reaches the tool layer.

Runtime: not re-probed.
