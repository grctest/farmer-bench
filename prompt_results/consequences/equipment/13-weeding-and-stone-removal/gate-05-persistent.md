# Gate 5 - Persistent

Stone load, seedbank, resistance, compaction, wear, debt and damaged output
survive documented ticks/phases/years.

## Evidence (source-verified)

- `field.stoneLoad`, `weedSeedbank`, `weedResistance`, `compaction`,
  `sprayDamage` persist on field state; validated by the invariant hub
  (`assertFieldChemicalState` bounds seedbank, carryover and resistance 0..1).
- Machine condition/hours/calibration persist.
- Harvest lots persist grade, bruise and storage quality.
- Year boundary: nothing clears seedbank, stone load, compaction or resistance
  in source; `weedResistance` resets its same-mode streak at year boundaries
  (resistance helper), not its accumulated factor.
- Multi-season seedbank is projected by `projectWeedSeedbank` (advisory).
- No 730-day replay was executed.

## Verdict

Persistent in source; runtime multi-season not re-probed.
