# Gate 5 - Persistent

Condition, storm/flood stamps, spoilage, contamination, outage debt and damaged
output survive documented boundaries.

## Evidence (source-verified)

- Structure `condition`, `resaleValueCents`, `stormDamagePct`,
  `lastStormDamageEventId`, `infrastructureAssetId` persist.
- Stored lots persist grade, moisture, `storageLossPct`, pest and heat stamps.
- Fuel lot grade/contamination stamps and tank condition persist; cleanup does
  not clear a contamination stamp.
- Power `gridUp`, `outageDaysRemaining`, `generatorFuelL`, automation load persist.
- Protected structures persist in `extendedSystems.protectedStructures` and
  `state.structures`; greenhouse climate fault windows use absolute day
  ordinals.
- Year boundary: nothing clears condition, storm stamps, spoilage,
  contamination, outage debt or protected-structure records in source.
- No 730-day replay was executed.

## Verdict

Persistent in source; runtime carryover not re-probed.
