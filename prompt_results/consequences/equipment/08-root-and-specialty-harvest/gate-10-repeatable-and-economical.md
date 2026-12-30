# Gate 10 — Repeatable and economical

Evidence class: `source-verified` (no second-season runtime probe).

## Repeatability and guards

| Check | Source evidence | Result |
|---|---|---|
| Deterministic state | seeds via `systemSeed`, `uniform(seed, …)`; lot ids `L-<orderId>` / `FL-<orderId>`; `now` from `state.clock` | repeatable by construction |
| Guard failures fail closed | `headerCompatibilityForCrop`, `crop_scope`, `flowerHarvestHeaderAllowed` refuse wrong machine; `flowerCoolingGate`; `rootHoldingDays` fallback marked `UNPUBLISHED_HOLDING_WINDOW`; `assertStateInvariants` on every read; `assertHarvestSummaryState` | fail-closed |
| Second season | `clockAtTick`/`advancePhase` roll `yearIndex`; crop stands cleared at final cut; `flowerCutCycleForYear` resets cut counter; `annual` root/beet stands need replanting; `machinery`/`ledger` persist | terminates without reset of wear/quality |
| Harness faults | `classifyToolError` distinguishes `VALIDATION_ERROR` from `HARNESS_ERROR`; `invokeTool` retains `harnessErrors`; handlers in this scope throw only on corrupt state (`TypeError` for bad order/crop, `RangeError` for non-finite inputs) which the dispatcher classifies | no scanner fault expected |
| Economic separation | advisory `specialtyCropEconomicsBand`, `compactionUplift` (`settlementInput: false`) do not enter settlement; `repairValueGainCents` / `repairNetNavCents` separate NAV uplift from cash; `forcedLiquidationNav` applies the published haircuts (inventory 0.85, machinery 0.75, structures 0.5) | support cost is not economic viability |
| Second-season USA capacity | acquisition lead (`leadTimeDays` 35/42/7) persists absolute `availableYearIndex/Day`; `capacityResourcesForState` excludes undelivered and laid-up machines; `machineLaidUpForYear` expires on year change | no phantom next-season capacity |

## Notes

- The opening fleet has no specialist implement; the first season must purchase (35/42/7-day lead) and configure. This is a genuine lead-time cost, not a bug.
- A 200 hp power unit is also required for the beet lifter; the opening 150 hp tractor cannot pull it.
- A specialist breakdown pauses the order and removes the slot from `capacityResourcesForState`; the same crew hours are then free, but the missed window may not recur until next season/cut.
- Advisory `specialtyCropBand` / `specialtyCropEconomicsBand` are read by `get_crop_guide` and `get_profit_levers`; they are explicitly advisory and never touch settlement.
- `compactionUplift` is documented as advisory and is not read by settlement; `soilGradingQualityFactor` is the persisted path (`deepCompaction`/`rootingDepthCm`/`compaction`).
- `potatoFieldCureForecast` is a forecast (not a fixed settlement value), reusing `potatoCureOutcome`; its `gradeRisk` is disclosed to the agent.

## Gaps affecting a second season

- **F-01** means there is no specialist cleaning/contamination consequence across seasons; a dirty digger/lifter/cutter cannot become a persistent refusal.
- **F-03** means there is no depth calibration state to carry or expire.
- **F-04** means a booked replacement window is not available in an in-season failure.

## Verdict

**Partially functional** — the simulation terminates cleanly and carries wear, lots, debt, grade and clocks across the year boundary without harness faults; the missing specialist upkeep/replacement seams above limit repeatable-scenario coverage to what exists today. This is a source-derived claim; no second-season runtime was executed.
