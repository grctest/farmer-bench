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

### SH-08 - Lifespan is advisory for culling (Low)

`lifespanDays: 2190` is a growth-curve field; `cullClassForHerd` decides `lame_ewe` from condition/health/disease, not from lifespan. That is a deliberate simplification, but the prompt treats lifespan as a death/cull input; no reader consumes it for culling.

- Fix: either document lifespan as descriptive only, or consume it in a senescence term in `cullClassForHerd`/mortality.
- Positive regression: a ewe at 2,190+ days shows an age-related cull reason.
- Negative regression: a young lame ewe is still culled on health.

### SH-F02 - Ram EPD consequence not traced (Low)

`selectionIndex` exists, but whether a chosen ram's index changes lamb weight/grade was not traced in this session (same C-F4-style gap as the beef audit). Marked unverified.
