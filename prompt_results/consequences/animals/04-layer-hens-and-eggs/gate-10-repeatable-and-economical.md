# Gate 10 - Repeatable and economical

**Gate verdict: PASS WITH GAPS** - a second lay year and a second molt are reachable with no harness fault in the layer path, and guard refusals leave state unchanged; the small-flock chore economics are thin and unverified at runtime.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `manage_poultry action=molt\|light\|register`, `perform_species_chore`, `manage_livestock action=feed\|collect\|sell`, `sell_product`. |
| Registration/availability predicate | Live at day 1; the molt action needs a registered laying batch. |
| Handler | `startForcedMolt`, `setLayerLightProgram`, `advanceLayerProgramNight`, `performSpeciesChore`. |
| Engine mutation | Molt stamps `moltYearIndex/moltDay`, `shellQualityPct - 6` (floor 60), `moltCount + 1`; after `MOLT_RECOVERY_DAYS` (45) the stamp is deleted and shell `+4` (cap 100). `layerAgeFactor` tapers from 1 to a 0.6 floor and never returns 0 after maturity. |
| Scheduler/Night caller | `advanceLayerProgramNight` on every Night. |
| Persisted state | `poultryCycle.batches[].moltDay/moltYearIndex/photoperiodHours/shellQualityPct`, `moltCount`, `ageOffsetDays`. Across a second year the ordinals keep growing (`yearIndex*365+day`). |
| Observation/alert | `poultry:molt:*`, `poultry:shell:*`, `poultry:light:*`, `poultryNextActions`, `flock.moltRecoveryRemaining`, `daysToMolt`. |
| Recovery action | Molt (2,500c) + light program; or depopulate and re-buy. |
| Buyer/disposal gate | Unchanged through the second year. |
| Ledger/NAV settlement | Molt posts labor/cash 2,500c once per batch; egg revenue continues through the taper. |
| Exact source symbol | `startForcedMolt`, `MOLT_COST_CENTS`, `MOLT_RECOVERY_DAYS`, `layerAgeFactor`, `layerProductionFactor`, `advanceLayerProgramNight`, `setIncubatorEggs` (batch compaction), `compactPoultryBatches`. |
| Evidence class | source-verified. |

## What is proven

- **Second lay cycle**: molt sets a 45-day recovery; recovery raises shell quality and clears the molt stamps, after which `layerLayMultiplier` returns to the light/shell/age product instead of the 0.15 molt weight. `moltCount` records the cycle and a second molt is accepted once the first stamp is gone (`ALREADY_MOLTING` otherwise).
- **No permanent deadlock**: `compactPoultryBatches` folds finished and empty batches and merges laying cohorts so the 12-batch incubator bound never becomes a permanent lock; `setIncubatorEggs` counts only pipeline batches.
- **Guard paths fail safely**: `startForcedMolt` refuses with `NOT_READY`, `BATCH_REQUIRED`, `ALREADY_MOLTING`, `UNKNOWN_BATCH`, `INSUFFICIENT_FUNDS` without mutating state; `setLayerLightProgram` refuses `VALIDATION_ERROR`/`NOT_READY`/`UNKNOWN_BATCH`; `performSpeciesChore` refuses `PRECONDITION_FAILED`, `INSUFFICIENT_PRODUCTION`, `WITHDRAWAL_BLOCKED`, `INSUFFICIENT_FUNDS`, `WRONG_SPECIES` before/without stacking effects.
- **Support cost is separate from viability**: the 700c/day egg collection, 1,400c/14-day litter and 900c/7-day brooder chores are fixed per flock, while the flock produces at 0.85 product units per head-day x multipliers. At the opening 60 head with the registered-batch multiplier (about 0.85 early), source arithmetic gives roughly 1,150c/day of egg value against roughly 250c of feed at the opening lot basis plus roughly 930c/day of chore cost - near break-even early and positive only as the age multiplier rises or the flock grows. These are source-derived estimates, not runtime cash.

## What is not proven / gaps

- No 730-day run was executed; the second-year behavior is derived from ordinal math and the absence of a terminal state for a laying batch.
- The batch/cohort merge in `compactPoultryBatches` preserves bird totals but takes the minimum shell quality and maximum photoperiod across merged batches, so a merge can silently lower a later flock's shell grade. Noted, not filed.
- The economics above omit welfare/certification premiums, weather, mortality, labor availability and taxes; no profitability claim is made.
