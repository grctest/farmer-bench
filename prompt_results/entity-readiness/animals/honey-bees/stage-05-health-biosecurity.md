# Stage 5 - Health and biosecurity

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Varroa | apiary start mite 0.1, growth 0.001/day (`apiary.json`); `VARROA_BROOD_PEAK_DAY = 190`, `VARROA_BROOD_SPREAD_DAYS = 70`, `VARROA_WINTER_GROWTH_FLOOR = 0.08` (`src/farmbench/engine/apiary-quality.ts`) | source-verified |
| Treatment | treatment due day 42, 14-day withdrawal (`apiary.json`); efficacy 0.83/0.92 in the treatment path | source-verified (catalog constants) |
| Queen | annual failure 0.175, queenless loss 7.5%/week, requeen recovery 25 days (`apiary.json`) | source-verified |
| Mortality | baseline 0.0005/day (`apiary.json`) | source-verified |
| Withdrawal blocks honey sale | `honeyTradeBlocked` is the shared hold every honey outlet calls before cash/inventory moves (`src/farmbench/tools/livestock/registry-apiary-harvest.ts`) | source-verified |
| No self-report | colony state is engine-derived; tools cannot set mite load | source-verified |

## Findings

None new. A caller cannot self-report mite load or queen status: the harvest/upkeep handlers read persisted colony state.
