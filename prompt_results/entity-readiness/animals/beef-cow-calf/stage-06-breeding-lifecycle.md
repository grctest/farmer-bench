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

**Enhancement pass - corrected.** The cull-threshold claim is not true for `beef_cow_calf`: `cullClassForHerd`'s beef path is the default branch (`livestock-cohorts.ts:1690-1700`) and tests breeding status, `daysOpen > 90` and BCS, not age. The same reset does hit (a) the 450-day breeding-readiness gate (`registry-livestock-husbandry.ts:320-371`, `advanced-reproduction.ts:97-125`), which is the High-severity consequence recorded under BC-F01, and (b) age-derived growth weight (`livestock-tick.ts:549-553`, `livestock-cohorts.ts:274`, `livestock-detail-tick.ts:260-261`). Same root cause and fix as BC-F01.

### BC-F04 - EPD effect depth not verified (Low -> resolved)

`selectionIndex`/`inbreedingCoefficient` exist, but I did not trace whether a chosen sire's EPDs actually shift calf birth/weaning weight and grade in the tick (C-F4 / pre-sale calf grade is still open per the prompt). Marked not verified rather than claimed.

**Enhancement pass - resolved.** The path is traceable: sire birth-weight EPD reaches newborn weight at breeding (`registry-livestock-husbandry.ts:384-394`, `livestock-genetics.ts:163-206`); weaning/yearling EPDs feed `epdGrowthMultiplier` (`livestock-genetics.ts:214-235`) consumed at `livestock-cohorts.ts:669,1277`; marbling EPD feeds the calf grade (`livestock-processing.ts:1074-1092`); `selectionIndex` ranks mating pairs (`livestock-genetics.ts:336-355`). A runtime assertion is still future work.
