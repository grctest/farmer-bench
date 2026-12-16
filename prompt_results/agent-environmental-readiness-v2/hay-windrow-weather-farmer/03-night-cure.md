# Stage 3 — Night cure

Question: does the Night pass dry windrows on the forage stream and charge spoilage independently?

## What works

- **source-verified** `advanceForageNight` (`forage.ts:773`) runs on the Night tick, lowers windrow moisture by a weather-dependent drying term (`record.moisturePct - drying + (rained ? 9 : 0)`, clamped 12..90), reduces quality (`- (rained ? 6 : 0) - (moisturePct > 30 ? 1 : 0)`), and flips status to `ready` once moisture is inside the profile's safe band (`crop.safeMoistureBandPct[1]`).
- **source-verified** rain rewets the windrow (+9 points) and costs quality, so weather is a real driver in both directions.
- **source-verified** draws are on the isolated forage stream through the shared seeded RNG, so a replay reproduces the same cure.

## Gaps

- The drying amount is a simple per-night constant plus rain (no humidity, temperature or solar term), so a cool humid night and a hot dry one cure identically.
- Spoilage is charged as quality points only; there is no dry-matter mass loss until baling.
- If the forage seam is absent the whole Night pass is a no-op, so a run without it keeps identical hashes (documented optional behavior).

## Fix

- Use the day's `relativeHumidityPct`, `tMaxC` and `solarMj` to scale the drying term (e.g. VPD-based), keeping the seeded stream for any noise.
