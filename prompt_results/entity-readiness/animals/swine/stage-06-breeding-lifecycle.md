# Stage 6 - Breeding and lifecycle timing

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Breeding gate | `BREEDING_WINDOWS.sow = { minAgeDays: 240, minConditionScore: 2.5, gestationDays: 114 }` (`src/farmbench/engine/livestock-breeding.ts`) | source-verified |
| Reproduction curve | `REPRODUCTION_CURVES.sow = { gestationDays: 114, voluntaryWaitDays: 5, targetCalvingIntervalDays: 160, litterSize: 10 }` (`src/farmbench/engine/livestock-growth.ts`) | source-verified |
| Live Night authority | `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight`; `livestock-growth.ts#advanceReproduction` has no live callers (prompt note) | source-verified |
| Gestation agreement | catalog and engine agree at 114 (prompt note; `BREEDING_WINDOWS` confirms 114) | source-verified |
| Farrowing | `advanceHerdGestation` calves in-run, resets `daysSinceBirth` to 0, and `lastFarrowing*` is stamped for swine | source-verified |
| Growth | `SPECIES_GROWTH_CURVES.swine`: 1.5/7/140 kg, 120 d, FCR 3, replacement 0.4, lifespan 900 | source-verified |
| Early breeding | below 240 d or BCS 2.5 refused by the gate | source-verified |

## Findings

### SW-F02 - Farrowing resets the herd age clock (Medium)

As with beef cows, a successful farrow returns `daysSinceBirth: 0` (`src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`). The same field feeds cull classification (900-day sow retirement, replacement policy) and growth. After farrowing, a sow herd appears newborn.

- Fix: keep dam age and newborn age separate (e.g. `newbornAgeDays` on the detail seam).
- Positive regression: a 950-day sow that farrows still reports aged-sow cull status.
- Negative regression: piglet colostrum window still closes after 2 days.
