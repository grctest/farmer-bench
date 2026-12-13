# Stage 2 - Light programme

Does the agent set light hours through a real tool with bounded cost and a persisted value?

**Verdict: PARTIAL.** Real tool, persisted value and bounds. Cost is not bounded - it is
zero.

## Source path

`manage_poultry action=light` (`src/farmbench/tools/registry/poultry.ts`, lines 200-226,
schema at 115-132) calls `src/farmbench/engine/poultry.ts#setLayerLightProgram`
(lines 531-579):

- validates `hours` within `LAY_LIGHT_HOURS_MIN = 8` and `LAY_LIGHT_HOURS_MAX = 18`
  (lines 40-41, 543-549);
- targets all laying/rearing batches or one `batchId`, refusing `UNKNOWN_BATCH`/`NOT_READY`;
- persists `photoperiodHours` on each target batch (`withCycle`, line 572);
- returns `costCents: 0` (line 575) and posts no ledger entry.

## What works

- The value is persisted in poultry-cycle state and read back by
  `layerLayMultiplier` (`photoperiodHours ?? 12`, line 647) and by the observation
  (line 1012).
- The 8-18 h invariant prevents nonsensical values, and the tool is exposed in the
  public schema with both camelCase and snake_case aliases.

## What is broken

- **Lighting is free.** There is no electricity or infrastructure cost, so the optimal
  policy is trivially "set 14-18 h and leave it" - the agent never trades light against
  cash. That is LPE-01.
- `_clock` is unused, so there is no seasonality, no minimum change interval and no
  natural-day-length coupling (LPE-04). The default for an unset batch is a constant 12 h
  in every month, even though `dayLengthHours`
  (`src/farmbench/engine/chill-photoperiod.ts`, lines 31-46) already models seasonal day
  length for crops.
- Molt is a separate paid action (`startForcedMolt`, `MOLT_COST_CENTS = 2500`,
  lines 587-639), so the light and molt programmes are not one coherent schedule.

## References

- Design intent: `lat.md/livestock.md#Poultry lifecycle and hatchery`,
  `lat.md/crops.md#Crop development` (seasonal day length).
- Source: `src/farmbench/engine/poultry.ts#setLayerLightProgram`,
  `src/farmbench/tools/registry/poultry.ts`.
