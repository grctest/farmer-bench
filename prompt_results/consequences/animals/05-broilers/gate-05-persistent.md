# Gate 5 - Persistent

Prompt `05-broilers` | Run identity as `README.md`. Evidence: **source-verified**; no runtime probe.

| Trace field | Record |
|---|---|
| Public tool/action and schema | All broiler mutations; year rollover via `end_day`/`advance_one_day` |
| Registration/availability predicate | n/a (persistence of committed state) |
| Handler | n/a |
| Engine mutation | State fields are replaced, never silently reset, by the tick and Night passes |
| Scheduler/Night caller | `advanceHerdForTick`; `runNightDomainPasses`; `disposalCompoundingNight` |
| Persisted state | `healthPct`, `avgWeightKg`, `daysSinceBirth`, `poultryCycle.batches[]` (set/hatch/placement/molt stamps), `speciesDetail`, `predation.beddingConditionPct`/`disposalMethod`, `disease`, `treatments`, `clinicalSick`, `quarantineUntilDay`, `movements`, `care.recentTasks`, `disposalCompoundedMovementIds`, `processorSlotLedger`, `scheduled` processing rows |
| Observation/alert | Same readouts before and after rollover (careStatus, poultryAlerts, standstill, withdrawal) |
| Recovery action | Same paid actions after rollover |
| Buyer/disposal gate | Same gate reads the persisted fields |
| Ledger/NAV settlement | Ledger postings persist; NAV reads the same fields |
| Exact source symbol | `src/farmbench/engine/poultry.ts#dateFromOrdinal`; `src/farmbench/engine/livestock.ts#advancePaddocksNight` (ordinal clocks); `src/farmbench/engine/care.ts#penCleaningDueDays`; `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` |
| Evidence class | source-verified |

Year-boundary assertions (source-derived):

- Every aging clock is an absolute ordinal `yearIndex*365 + day` (`poultry.ts#dateFromOrdinal` and its inverse; `livestock-husbandry.ts#clockOrdinalOf`; `livestock-movements` certificate ordinals), so day 365 -> day 1 of the next year is continuous, not a reset.
- `advanceHerdForTick` increments `daysSinceBirth` by one per Night (`min(10_000, +1)`); no code path resets it at rollover.
- `PoultryBatchState` set/hatch/placement/molt stamps are `yearIndex`+`day` pairs and persist; `advanceLayerProgramNight` compares them with the current ordinal.
- `disease.daysRemaining`, `treatments[].startedTick/withdrawalTicks`, `quarantineUntilDay`, `clinicalSick`, `avgWeightKg`, `feedReserve*`, `waterReserveL`, `predation.beddingConditionPct`, `care.recentTasks` and `movements` are plain persisted fields with no rollover clear.
- `disposalCompoundedMovementIds` and `processorSlotLedger` are keyed by day/year and retained.
- A restock through `buy_livestock` migrates active health stamps to the replacement id (`migrateRetiredHerdStamps`) instead of inheriting a clean slate.

Caveat: age/weight can be *reset by an action* (`placeChicks`, BR-03), not by the year boundary. That is a persistence defect of the action, recorded in `findings-and-fixes.md`.

Result: **PASS** (no silent reset at day 365).
