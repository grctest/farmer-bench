# Delta signs

All 120 published lens pairs were replayed with `runLensCounterfactual(lensId, '3')`. Evidence: `runtime-probed` against `artifact-derived` entries.

## Summary

| Family | Lenses | Delta match | Delta drift | Pass flip | Zero/negative delta |
|---|---|---|---|---|---|
| environmental | 55 | 20 | 35 | 12 | 12 |
| sales | 65 | 15 | 50 | 0 | 0 |
| **total** | **120** | **35** | **85** | **12** | **12** |

- Artifact delta sum: **46,988,723¢**; recomputed sum: **22,461,004¢**.
- Recomputed delta range: **0¢ to 4,000,000¢**; all 12 non-positive results are exactly 0¢.
- Metric and seed fields matched on all 120 entries; every recomputed `pass` equals `deltaCents > 0`, so the 12 zero-delta lenses are also 12 `pass: false` results (artifact records `pass: true` for all 120).

## Lenses whose sign/pass flipped

All 12 are environmental `cropLens` entries (seam `growing crops yield`, `metric: nav`) whose artifact delta was 1,280,000–1,920,000¢ and whose recomputed delta is 0¢:

| Lens | Artifact delta (¢) | Recomputed delta (¢) |
|---|---:|---:|
| `sunlight-day-length-farmer` | 1,600,000 | 0 |
| `flowering-heat-shatter-farmer` | 1,600,000 | 0 |
| `heat-dome-extreme-farmer` | 1,920,000 | 0 |
| `hail-swath-farmer` | 1,760,000 | 0 |
| `frost-chain-farmer` | 1,680,000 | 0 |
| `humidity-leaf-wetness-disease-farmer` | 1,520,000 | 0 |
| `smoke-lightning-work-window-farmer` | 1,440,000 | 0 |
| `multi-year-climate-regime-farmer` | 1,760,000 | 0 |
| `field-microclimate-farmer` | 1,280,000 | 0 |
| `weather-spray-stop-breaches-farmer` | 1,440,000 | 0 |
| `bloom-calendar-farmer` | 1,440,000 | 0 |
| `drought-heat-at-bloom-farmer` | 1,840,000 | 0 |

Representative non-failing but drifted deltas:

| Lens | Artifact delta (¢) | Recomputed delta (¢) |
|---|---:|---:|
| `heavy-rain-crusting-farmer` | 54,392 | 52,440 |
| `rainfall-regime-farmer` | 142,479 | 131,624 |
| `seasonal-price-path-farmer` | 17,949 | 19,950 |
| `soil-class-ceiling-stones-farmer` | 50,413 | 48,604 |

## Root cause of the zero crop-lens deltas

`cropTransform` (`src/farmbench/runner/lifecycle-drivers-environmental.ts#cropTransform`, line 313) writes only `field.cropStand` on the first field:

```ts
patchFirstField(state, () => ({
  frostGuardOrdinal: 0,
  frostGuardSurvivalFactor: 1,
  cropStand: pairedCropStand(yieldPerAcre(arm)),
}))
```

But `scoreFarmRun` → `cropAssetValues` (`src/farmbench/engine/scoring.ts#cropAssetValues`, line 1580) delegates to `zoneCropValues(state, field)` (`src/farmbench/engine/realism/zone-nav.ts#zoneCropValues`, line 17) first. When the opening field has zone-level `cropStand`s (the standard realism state), the zone branch returns a non-null value and the field-level `cropStand` set by `cropTransform` is ignored. Careful and control therefore price the same zone stands and return 0¢ delta while producing different state hashes.

## Observed state/score effects

- No tool rejection codes are emitted by this offline harness.
- The harness returns `pass: false` for the 12 zero-delta lenses instead of rejecting or throwing.
- `assertLensCounterfactualDelta` (`src/farmbench/runner/scenario-library.ts:989`) would flag all 12 with `counterfactual failed the NAV/cash ordering`, but nothing inside the harness itself fails closed.
