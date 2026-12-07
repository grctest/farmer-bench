# Gate 03 — Progressive and bounded

Degradation compounds nightly under published clamps; there is no instant arbitrary reset.

- One canonical grain shrink formula: `grainNightShrinkLoss` (`drying.ts:388-419`) dispatches
  open-air staging, wet-bin spoilage (`wetBinSpoilageBu`, rate `WET_BIN_SPOILAGE_RATE_PER_HOUR`
  = 0.001), neglected/prepped bin decay and bin-mixing share. It is called once per lot in
  `market-system.ts:561`.
- Bounded multipliers: bin-prep multipliers are clamped (`assertSpoilageMultiplier` 0..3,
  `drying.ts:207-211`); `storage_sensitive` applies a 1.25 factor (`drying.ts:293`).
- Heating is a real one-night loss (`siloHeatingLossBu`, `SILO_HEATING_LOSS_RATE_PER_DAY`) plus
  a notice, not a notice alone (`market-system.ts:568-596`).
- Mycotoxin index is bounded 0..100 (`drying.ts:945-954`) and composes DON risk as a floor
  through `donAdjustedMycotoxinRisk`.
- Co-storage contagion is capped at 25 points and 16 mates (`drying.ts:1072-1075,1162`).

Verdict: **pass** (source-verified progression and bounds). Exact per-night magnitudes are
provisional calibration and not runtime-probed.
