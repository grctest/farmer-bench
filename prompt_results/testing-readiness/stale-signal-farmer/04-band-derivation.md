# Error-band derivation

Design: `lat.md/information-programs.md#Advice and rumours` - the band comes from
published parameters and the reported value, never the realized noise draw, so
`value ± errorBand` cannot algebraically recover hidden truth.

## Source evidence

- `src/farmbench/engine/info-network.ts#adviceObservation` (`info-network.ts:429-468`):
  - `value = truth * (1 + bias) + noise * (1 - accuracy) * |truth|`, rounded to 2 dp
    (`info-network.ts:442-446`);
  - `fidelity = clamp(fidelityMultiplier, 0.15, 1)` (`info-network.ts:449-452`);
  - `bound = (|bias| + (1 - accuracy)) * max(1, |rounded|) * 1.5 * fidelity`
    (`info-network.ts:453-457`);
  - `errorBand = ceil(bound * 4) / 4` (`info-network.ts:458`).
- The `noise` argument appears only in `value`; it is not referenced by `bound`.
  `AdviceObservation` (`info-network.ts:409-422`) publishes `sourceId`, `kind`, `value`,
  `errorBand`, `accuracy`, `bias`, `conflictOfInterest` - no truth and no noise.

## Observed behaviour

- Runtime: market analyst price read published `value 454.54`, `errorBand 170.5`,
  `accuracy 0.6`, `bias 0.1`. Recomputing the bound from the published parameters
  (`(0.1+0.4) * 454.54 * 1.5 * 0.5 = 170.45`, rounded up to 170.5) matches exactly.
- Two different noise draws with the same truth and fidelity give the same band; only
  `value` moves (source-verified by the formula, and the band is invariant to `noise`).

## Result

PASS. The band is published-parameter-only. One minor scale discontinuity at
`|value| = 1` is recorded as SS-2 in `findings-and-fixes.md`.
