# Stage 2 — Exposure

Question: does `openAirExposureLossBu` apply the uncovered and vermin multipliers from persisted stage state?

## What works

- **source-verified** `openAirExposureLossBu(quantityBu, days, lossRatePerDay, prepMultiplier,
  coverMultiplier, verminMultiplier)` compounds `1 − (1 − rate)^days` with all three multipliers,
  validates bounds (multipliers 0..3) and returns safe whole bushels.
- **source-verified** the Night shrink calls it for a staged outdoor lot with `days = 1`,
  `lossRatePerDay = 0.001`, and both `OPEN_AIR_UNCOVERED_MULTIPLIER` (1.5) and
  `OPEN_AIR_VERMIN_MULTIPLIER` (1.4) - always, from constants (`drying.ts:668-679`).
- **source-verified** the multipliers are exported and documented as provisional.

## Gaps

- **source-verified** the coverage and vermin multipliers are not read from any lot or farm state: there is no `covered` flag, no tarp action and no vermin-control record on the lot. The prompt's "[High] staged outdoor lots always pay both multipliers: there is no cover or vermin-control state and no covering tool" is confirmed exactly.
- The multipliers are applied even to a one-hour staging; there is no hourly term.
- Bin prep/baiting affects a stored bin's spoilage, not a staged lot.

## Fix

- Add `stagedCover` and a `bait`/`cover` action (or reuse `manage_storage action=bin_prep`) that writes a cover state, and pass `coverMultiplier`/`verminMultiplier` from state (1 when covered/baited) in `grainNightShrinkLoss`.
