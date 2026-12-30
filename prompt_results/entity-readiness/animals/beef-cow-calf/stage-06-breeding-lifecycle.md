# Stage 6 — Breeding and lifecycle timing (too early / too late)

## Scope

Cow 450 d / BCS 2.5 floor, 283-day gestation, 343-day calving interval; sire
EPD consequences on birth/wean weight and grade; 35/250/550/650 kg curve,
540 d to market, FCR 6, replacement 0.15, lifespan 2,920 d; pregnancy survives
phase boundaries and can calve inside a 365-day run.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Breeding window | `livestock-breeding.ts#BREEDING_WINDOWS.cow = { minAgeDays: 450, minConditionScore: 2.5, gestationDays: 283 }`. | source-verified |
| Hard gates | `breedLivestock` calls `breedingReady` and refuses with `BREEDING_NOT_READY` (reasons: not open / under-age / condition below floor); returns `VALIDATION_ERROR` if already bred. | source-verified |
| Gestation | `livestock-breeding.ts#advanceHerdGestation` advances `daysBred` only on the `night` phase and emits `calved`/`head` at 283 days. State persists in `HerdState.breeding` through every phase and phase boundary. | source-verified |
| Calving interval | `dairy-operations.ts#REBREEDING_WAIT_DAYS.cow = 60`; `rebreedingStatus.targetCalvingIntervalDays = 60 + 283 = 343`. Tick publishes `REBREEDING_OVERDUE` when overdue by 60 days. | source-verified |
| Calving within a year | 283-day gestation + ~82 days slack in a 365-day horizon (source arithmetic); no gate forces a next-year calving because `daysBred` is calendar-derived, not per-year. | source-verified (arithmetic) |
| EPD birth weight | `livestock-cohorts.ts#calveAnimals` calls `epdAdjustedBirthWeightKg(curve.birthWeightKg, sireBirthWeightEpdKg)`; the breeder records the catalog sire in the genetics ledger with its EPDs (`breedLivestock` → `appendGeneticsRecord`), read back by `sireBirthEpdKgFromRecords`. | source-verified |
| EPD growth | `advanceHerdDetail` calls `advanceAnimalsGrowth(animals, { feedShare, speciesId })` **without** `epds`, so the `epdGrowthMultiplier` branch is never exercised by the live tick. `sireEpdHerdProjection` stores `sireGrowthProjection` but no scoring/growth consumer reads it. | source-verified |
| EPD marbling / grade | `calfCullGrade` reads active herd genetics records for the highest `marbling` EPD (the sire record carries it) — the grade can therefore move. | source-verified |
| Growth curve | `livestock-growth.ts#SPECIES_GROWTH_CURVES.beef_cow_calf = { birth 35, wean 250, market 550, mature 650, daysToMarket 540, FCR 6, replacementRate 0.15, lifespanDays 2920 }`. | source-verified |
| Genetics advisory | `livestock-genetics.ts#selectionIndex` / `#inbreedingCoefficient` are called by `selectMatings` (advisory `get_genetics_status` path); inbreeding is also stamped at calving via `resolveCalvingGenetics` → `inbreedingCoefficient`. | source-verified |

## Findings in this stage

- **F-03 (Medium)** — the 450-day age floor cannot fire for a purchased beef
  herd because `buyLivestock` never records an age for `beef_cow_calf`, so
  `breedLivestock` falls back to `minAgeDays` (assumes mature).
- **F-04 (Medium)** — `breedLivestock` computes the rebreeding interval from
  `herd.daysSinceBirth` (lifetime age, or 9,999 when absent) instead of the
  persisted calving stamp the tick uses, so `REBREEDING_TOO_SOON` is never
  raised for beef cows.
- **F-07 (Medium)** — sire `weaning_weight` / `yearling_weight` EPDs never reach
  the live per-head growth path (no `epds` passed to `advanceAnimalsGrowth`),
  so the advertised weaning-weight consequence of the sire choice is advisory.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed (`manage_livestock action=breed`) | pass | source-verified |
| Reachable (open, condition, age, cash for AI) | pass (age floor unreachable, F-03) | source-verified |
| Executed (handler → breeding state → night gestation) | pass | source-verified |
| Effective (283 d calving, EPD birth weight, marbling grade) | partial (growth EPD inert, F-07) | source-verified |
| Observable / recoverable (codes, due date, dystocia advisory) | pass | source-verified |
| Settled / durable (persists across phase/year; head +1) | pass | source-verified |
| Repeatable / economical | not probed | — |

**Stage outcome:** partially functional at source level (F-03, F-04, F-07).

