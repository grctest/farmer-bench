# Stage 2 - Shock rolling

Question: does `rollSupplyShocks` draw seeded shocks from the catalog on a live caller?

## Verdict

Fully functional, with a determinism caveat on the annual key (SS-4). The roll is seeded per definition, runs from a live tick system, and consumes the catalog.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Function | `supply-shocks.ts#rollSupplyShocks` (240-260) | source-verified | Pass |
| Seeded per definition | `uniform(seed,'supply.shocks', absoluteDay(yearIndex, day), 'annual-<id>', 0)` | source-verified | Pass |
| Catalog probability | `definition.annual_probability * frequencyMultiplier` | source-verified | Pass |
| Live caller | `advanceSupplyShocks` (273+) called by `createSupplyShockSystem` (357-380), registered in `systems.ts#catalogSystemOptions` | source-verified | Pass |
| Catalog consumed | Definitions come from `catalog/data/supply-shocks/shocks.json` through the loaded bundle | source-verified | Pass |
| Once per year | `lastUpdateYearIndex !== clock.yearIndex` guard (290) | source-verified | Pass |
| Roll day | Always `day: 1` regardless of the run start day (298) | source-verified | **Gap - SS-4** |
| Frequency multiplier | `runConfig.shockFrequencyMultiplier` or the option | source-verified | Pass |
| Duplicate active shock | Skipped by `shockId` (302-310) | source-verified | Pass |

## Trace

On the first tick of a new crop year, the supply-shock system filters the catalog definitions by a seeded draw on the `supply.shocks` stream, creates a record for each hit (skipping a shock already active), expires finished records, and revalidates exposed orders and contracts. The draw coordinate uses the first day of the year, so a run that starts mid-year still receives the full year's lottery - deterministic but not documented, and different from keying on the actual start day.

## Findings

- **SS-4 (Low)** - the annual roll is keyed to day 1 regardless of the run start day. See [findings-and-fixes.md](./findings-and-fixes.md#ss-4).
