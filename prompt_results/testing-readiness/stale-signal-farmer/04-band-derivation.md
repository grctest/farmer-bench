# Path 4 - Band derivation

Claim under test: `adviceObservation` must derive the band from published
parameters, not the hidden draw (`lat.md/providers.md#Fidelity and
perturbation`).

## Source evidence (source-verified)

`src/farmbench/engine/info-network.ts#adviceObservation`:

- `value = truth * (1 + bias) + noise * (1 - accuracy) * |truth or 1|`, rounded to
  2 decimals.
- `fidelity = clamp(fidelityMultiplier, 0.15, 1)`.
- `bound = (|bias| + (1 - accuracy)) * max(1, |rounded|) * 1.5 * fidelity`.
- `errorBand = ceil(bound * 4) / 4` (0.25-unit buckets).

The band reads only `accuracy`, `bias`, `fidelity` and the **rounded reported
value**. It never reads `noise` or `truth` after `value` is computed, so the
realized draw cannot be inverted from the band. The `1.5` slack plus the
`max(1, |value|)` scale keep the band above the worst-case noise contribution
(`(1 - accuracy) * |truth|`).

The public form `adviceSource`/`adviceObservation` omits any `truth` field
(`lat.md/information-programs.md#Advice and rumours`), and `infoNetworkSnapshot`
publishes only bounded reads.

## Observed state changes

None - pure function; the persisted advice read is the only state.

## Rejection codes

`RangeError` for non-finite truth/noise (engine contract, not a tool code).

## Score effect

None directly; narrower bands improve later decisions.

## Verdict

PASS (source-verified). The band is a published-parameter construction, not a
disguised residual.
