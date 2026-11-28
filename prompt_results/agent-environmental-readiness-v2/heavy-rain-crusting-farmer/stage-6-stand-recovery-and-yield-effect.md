# Stage 6 — Stand recovery and yield effect

Final population feeding yield factors; is the crust penalty real and reconciled? Evidence: **[SRC]**.

- `crustEmergenceFactor` couples crust loss to yield; `stand.replantRecommended` and `crustLossPct` persist on the stand, so the penalty is settled rather than cosmetic. [SRC]
- Finding 2 (Low): `timing-curves.ts#crustingStandFactor:227-230` accepts only `(rainMmSincePlanting, daysToEmergence)` and passes `'loam'` unconditionally at the legacy call site; `crop-zones.ts:1435-1437` uses an ad-hoc `(stand?.crustRain48hMm ?? 0) * 0.875 + dayRainMm / 4` fallback when `field.rainMmLast24h` is absent, unlike `weather.ts#nextFieldRainAccumulator`. [SRC]
- Finding 3 (Low): `crop-operations.ts:1688-1696` computes `recoveredEmerged = round(emerged * (1 - newLossPct/100) / Math.max(0.01, 1 - oldLossPct/100))` without clamping to the stand target, so near-total prior loss can over-recover emerged plants. [SRC]

**Fix (finding 2)**: add an optional `soilTexture` parameter to `crustingStandFactor` (default `'loam'`) and route the fallback through `nextFieldRainAccumulator`. **Fix (finding 3)**: cap recovered emerged population at the stand target. No common-path settlement change.
