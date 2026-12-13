# Gate 5 - Persistent

Wear, service/fuel debt, asset condition/failure flags, crop damage and
liabilities survive documented boundaries.

## Evidence (source-verified)

- Machine `condition`, `engineHours`, `lastServiceEngineHours`, `readyTick`,
  `partsStatus`, `workshopJobId`, `stormDamagePct` and `lastStormDamageDay`
  live on the persisted machine record.
- Asset `conditionPct`, `failed`, `failedYearIndex/Day`,
  `lastConstructWorkOrderId/MachineId`, `lastInspectedYearIndex` and notice
  stamps persist on the infrastructure seam.
- Crop damage persists through the lot's grade/bruise/quality and the field
  compaction record.
- `repair_infrastructure_asset` clears failure only through the paid/construct
  path; a failed asset stays failed across ticks.
- Year boundary: nothing clears condition, failure flags or debt at day 365;
  infrastructure due days are year-scoped and re-noticed once per year. No
  730-day replay was executed (not re-probed).

## Verdict

Persistent in source. Runtime year-boundary durability: not re-probed.
