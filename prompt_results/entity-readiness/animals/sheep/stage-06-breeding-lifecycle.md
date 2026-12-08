# Stage 6 - Breeding and lifecycle timing (too early, too late)

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Breeding gate | `BREEDING_WINDOWS.ewe = { minAgeDays: 240, minConditionScore: 2.5, gestationDays: 147 }` (`src/farmbench/engine/livestock-breeding.ts`) | source-verified |
| Gestation authority | `advanceHerdGestation` uses `BREEDING_WINDOWS[species].gestationDays`; catalog and engine agree at 147 per the prompt note | source-verified |
| Litter | `REPRODUCTION_CURVES.ewe.litterSize = 1.5` with the accumulator on the herd seam | source-verified |
| Heat loss | `#gestationLossProbability` (0.25 cap) with THI | source-verified |
| Growth | `SPECIES_GROWTH_CURVES.sheep`: 4/25/55/80 kg, 150 d, FCR 5, lifespan 2,190 | source-verified |
| Genetics | `selectionIndex`/`inbreedingCoefficient` exist (`src/farmbench/engine/livestock-genetics.ts`) | source-verified |
| Cross-year gestation | 147 days < 365, and the breeding seam persists across phases and the year boundary | source-verified |

## Findings

### SH-08 (Low, corrected) - Lifespan is not advisory to culling

`lifespanDays: 2190` is a growth-curve field, and `cullClassForHerd` DOES use the same 2,190-day threshold: `const aged = age >= 2190` (`src/farmbench/engine/livestock-cohorts.ts:1658`), folded into the `lame_ewe` decision at `:1664` and into `monthsLate` at `:1677`. The defect is not a missing reader but a duplicated literal: the cull branch would keep 2,190 even if the curve changed.

- Fix: read `SPECIES_GROWTH_CURVES.sheep.lifespanDays` in `cullClassForHerd` (or document that the literal is the authority).
- Positive regression: changing the curve constant changes the cull threshold.
- Negative regression: a young lame ewe is still culled on health.

Enhancement-pass note: the original claim "no reader consumes it for culling" was wrong (source-verified above).

### [INVALIDATED] SH-F04 - Ram EPD consequence not traced (Low)

`selectionIndex` exists, but whether a chosen ram's index changes lamb weight/grade was not traced in this session. Marked unverified.

Invalidated in the enhancement pass (source-verified): sire growth EPDs are consumed by `sireEpdHerdProjection` (`src/farmbench/engine/livestock-cohorts.ts:1255-1290`) at `src/farmbench/engine/livestock-tick.ts:1715` and `src/farmbench/engine/observe-alerts.ts:3168`; per-head `epdGrowthMultiplier` applies at `livestock-cohorts.ts:669`; sire birth-weight EPD changes newborn weight in `calveAnimals` (`:1312-1318`). The consequence chain is present; only a regression test may be missing. (Note: this finding was mislabelled SH-F02 in the original stage doc; the canonical ID in `findings-and-fixes.md` is SH-F04.)

### NEW-01 - Lambing resets herd age to 0 and blocks rebreeding for 240 days (Medium)

`advanceHerdGestation` returns `daysSinceBirth: 0` when a pregnancy completes (`src/farmbench/engine/livestock-breeding.ts:334`). The rebreeding path then waits only the 45-day ewe voluntary wait (`REPRODUCTION_CURVES.ewe`, `src/farmbench/engine/livestock-growth.ts:395-400`) but the readiness gate requires `minAgeDays: 240` (`BREEDING_WINDOWS.ewe`, `livestock-breeding.ts:44`) from that reset clock (`registry-livestock-husbandry.ts:271-291`, `:320-371`; `advanced-reproduction.ts:104`). A second lambing inside the year is therefore impossible even though 45 + 147 days would fit.

- Fix: keep dam age and newborn age separate (do not reset the herd clock at parturition), or use days-since-parturition in the rebreeding gate.
- Positive regression: a herd that lambs on day 50 can be rebred after its 45-day wait and lamb twice in a year.
- Negative regression: an immature never-bred ewe is still refused below 240 days.
