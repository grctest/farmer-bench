# Stage 2 - Deadlines

Are the severity-scaled 24-72 h deadlines, late fines, and routine-versus-compounding distinction live and correct?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Handler | Engine authority | Persisted state | Observation | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Severity | none (state input) | - | `deadStockConditionSeverity({healthPct, diseaseSeverity})`: disease severity 0..1, else (100-health)/100, else 0.5 | `herd.healthPct`, `herd.disease.severity` | in `deadlineHours` | - | `src/farmbench/engine/waste-system.ts#deadStockConditionSeverity` | source-verified |
| Deadline | - | - | `deadStockDeadlineHours(severity)` = round(24 + 48*severity), bounds 24..72 h | - | `observation.sales.disposal[].deadlineHours`, `get_herd_status.disposalCompoundingPreview.deadlineDays` | - | `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours`, `#DEAD_STOCK_DEADLINE_MIN_HOURS` (24), `#DEAD_STOCK_DEADLINE_MAX_HOURS` (72) | source-verified |
| Compliance | `husbandry_task task=dispose` | `animalCareEntries` handler | `deadStockCompliance(severity, hoursElapsed)` = hours <= deadline | care task `dispose` recorded by `recordCareTask` | result data `disposal.code` | late fine `LATE_DISPOSAL_FINE_CENTS` = 15,000 posted as `losses` | `src/farmbench/engine/livestock-husbandry.ts#disposalClock`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| Pairing | both dispose paths | - | `pairedDisposalClear(deathOrdinals, disposeOrdinals)`: one later disposal clears one death | death movements + `care.recentTasks` | - | - | `src/farmbench/engine/care.ts#pairedDisposalClear` | source-verified |
| Compounding deadline | Night | - | `DISPOSAL_COMPOUND_DEADLINE_DAYS` = 2 (severe-end), `staleDisposalClock` uses the same severity deadline | `extendedSystems.disposalCompoundedMovementIds` | preview in `get_herd_status` | `fines` via `payOrAccrue` | `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock`, `#DISPOSAL_COMPOUND_DEADLINE_DAYS` | source-verified |

## Assessment

- The window is real and severity-scaled (24 h healthy/disease-free midpoint? no: 0.5 severity -> 48 h; diseased -> up to 72 h). Note the direction: higher severity means a *longer* deadline (24 + 48*severity). A more diseased carcass is allowed more hours. That matches the published "24-72 h" window and the comment "severe-end disposal deadline", but it is the opposite of the intuitive "worse carcass, faster removal". This is documented behaviour, not a defect, though the naming ("severe-end") implies the 72 h end is the severe case.
- `disposalClock` (the fine decision) measures lateness from the **latest** outstanding death (`Math.max(...pairing.remainingDeaths)`) while older carcasses may be much older; `staleDisposalClock` does the same (`outstandingDeath = Math.max(...outstandingOrdinals)`). Lateness is therefore understated when several carcasses accumulate. This is **F4**.
- The late fine is charged once at the disposal call (`animal-care.ts` lines 733-751), on top of any Night compounding already posted for the same carcass. There is no shared once-key between the two charges. Source-verified; not classified separately because they price different obligations (regulatory fine vs nightly nuisance/pathogen charge), but the overlap should be a documented decision.
