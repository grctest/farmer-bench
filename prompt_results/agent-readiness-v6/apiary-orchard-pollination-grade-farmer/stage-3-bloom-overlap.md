# Stage 3 — Bloom overlap

**Verdict:** Partially functional. Pollination factor does change realized yield only when hives are present during true flowering, but a standard fruit block cannot bear within the recorded one-season horizon (F106-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Sensitivity/coverage curve | `src/farmbench/engine/bees.ts#pollinationFactor:579`, `#pollinationSensitivity:544` | source-verified | pass |
| Flowering gate for delivery | `bees.ts:1473-1485` (`stageForGdd`, `bloomOverlapDays`) | source-verified | pass |
| Harvest consumes same factor | `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor:8`; `crop-completion-harvest.ts:1004,1047` | source-verified | pass |
| Bearing-age impossibility | `src/farmbench/engine/perennial-blocks.ts#harvestBlock:462,477` (`age < bearingAgeYears` → `NOT_BEARING`) | source-verified | **F106-01** |

## Complete trace

- **Exposed:** pollination effect published by catalog and `CROP_POLLINATION` table (apple 0.9, almond 1).
- **Reachable:** requires live flowering stand and hives in the contract window; no caller yield override.
- **Executed:** `canonicalPollinationFactor` feeds `harvestPollination` into the settled value factor (`crop-completion-harvest.ts:1047`).
- **Effective:** only the covered sensitivity band moves; factor clamped to `1 ± 0.15*sensitivity`.
- **Observable/recoverable:** flowering/pollination standings in observability tools; bloom-window alerts.
- **Settled/durable:** factor consumed at harvest, persisted on the graded lot.
- **Repeatable/economical:** apple/grape/peach/cherry cannot bear in one season (`NOT_BEARING`); only provisional strawberry (1y, `FAST_BEARING_PERENNIAL_PROVISIONAL`) is in-window (F106-01).
- **Finding link:** F106-01.

## Renewal (current source)

Renewed 2026-11-30: F106-01 open — 3–5 yr bearing ages exceed the 365-day horizon. Current symbols: `contractBloomSpray`, `rentedHivesForField`, `harvestBlock`, `settledValueFactor`, `computeNav`. Historical stage analysis above is retained.
