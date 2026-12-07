# Stage 6 - Breeding and lifecycle timing (too early, too late)

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Breeding gate | `BREEDING_WINDOWS.cow = { minAgeDays: 450, minConditionScore: 2.5, gestationDays: 283 }` (`src/farmbench/engine/livestock-breeding.ts`) | source-verified |
| Gestation | `advanceHerdGestation` runs only at Night, advances `daysBred`, calves in-run when due; pregnancy persists on `herd.breeding` across phases | source-verified |
| In-run calving | `livestock-tick.ts` merges the calving result, records birth, banks colostrum, applies dystocia; no "next year" forcing was found | source-verified |
| Heat loss | `#gestationLossProbability` (condition/health/disease/THI, cap 0.25) | source-verified |
| Genetics | `src/farmbench/engine/livestock-genetics.ts#selectionIndex` (238) and `#inbreedingCoefficient` (259) exist; EPD inputs flow through the breeding/sire path | source-verified |
| Growth | `SPECIES_GROWTH_CURVES.beef_cow_calf`: 35/250/550/650 kg, 540 d, FCR 6, lifespan 2,920 | source-verified |
| Horizon arithmetic | 283-day gestation fits 365; 343-day interval fits with 22 days slack | source-verified |

## Findings

### BC-F03 - Herd age reset at calving (Medium, same root as BC-F01)

After calving the herd's `daysSinceBirth` is 0. For a 365-day run this means the cow herd can never reach an age-based cull threshold in that same year after calving, while the newborn shares the same age. See stage 5 for the fix.

### BC-F04 - EPD effect depth not verified (Low)

`selectionIndex`/`inbreedingCoefficient` exist, but I did not trace whether a chosen sire's EPDs actually shift calf birth/weaning weight and grade in the tick (C-F4 / pre-sale calf grade is still open per the prompt). Marked not verified rather than claimed.
