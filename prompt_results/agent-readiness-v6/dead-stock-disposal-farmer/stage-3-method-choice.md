# Stage 3 — Method choice

## Stage verdict: Not functional

Two disposal vocabularies are registered, but only `husbandry_task task=dispose` records a `dispose` care task that clears the clock; `manage_predation action=dispose` pays a fee alone and leaves compounding running.

## Scope

Compare `husbandry_task task=dispose` (`renderer|compost`, compost needs fresh bedding) with `manage_predation action=dispose` (`render|compost|bury`, requires predation registration); verify which path records completion and clears the clock.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `husbandry_task` animal-care `*`, `manage_predation` predation `*`, no alias between `render`/`renderer` | source-verified |
| Provider schema/fallback/aliases | `disposalMethod` (animal-care) and `method` (predation) in fallback keys | source-verified |
| Dispatcher validation | method closed sets at animal-care.ts:362-367 and predation.ts:385-387 | source-verified |
| Handler | husbandry records `recordCareTask(paid, herdId, 'dispose', clock)` (animal-care.ts:264-270) and pays 1,500¢ compost / 5,000¢ renderer plus possible late fine (396-449); predation calls `chooseDisposalMethod` (predation.ts:82) | source-verified |
| Engine | `chooseDisposalMethod` pays `DISPOSAL_METHODS[method].costCents` and stores `disposalMethod` on the predation seam but never calls `recordCareTask` (predation.ts:378-404) | source-verified |
| Night caller | `staleDisposalClock` reads only `herd.care.recentTasks` for dispose ordinals (livestock-husbandry.ts:1097-1100) | source-verified |
| Persisted state/invariants | predation seam and care ledger validated by `assertPredationState`/invariants | source-verified |
| Observation | disposal slice reads care tasks, so predation disposal never shows `disposed:true` | source-verified |
| Ledger/NAV/scoring | both paths post real cash; only one clears the liability clock | source-verified |

## Positive path

`husbandry_task task=dispose` with fresh bedding pays the compost fee, records the care task, and `disposalClock`/`staleDisposalClock` see completion.

## Negative/guard path

`manage_predation action=dispose` pays the fee but leaves `disposeOrdinals` empty, so the herd remains stale and Night compounding charges continue.

## Findings

- **DS-A (High):** call `recordCareTask(paid, herdId, 'dispose', state.clock)` inside `src/farmbench/engine/predation.ts#chooseDisposalMethod` (the helper is already imported at predation.ts:12) so the predation path clears the same clock.
- **DS-E (Medium):** alias `render→renderer` and accept `bury` in `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (method validation near line 362) so both vocabularies settle through the clock-recording path.

Source label: source-verified throughout. No runtime probe was run.
