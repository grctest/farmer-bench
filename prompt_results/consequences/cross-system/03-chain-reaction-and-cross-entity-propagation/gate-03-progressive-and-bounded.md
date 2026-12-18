# Gate 3 - Progressive and bounded

**Verdict: PASS**

**Evidence class:** source-verified (constants read in `src/farmbench/engine/**`).

Repeated exposure compounds through the persisted carriers, and every compounding term is clamped by a published constant. No path was found where loss snowballs without a bound or resets instantly without paying.

| Path | Compounding term | Published clamp / bound | Exact symbol |
|---|---|---|---|
| Animal -> herd/cohort | Within-herd prevalence -> nightly mortality share; mortality debt | prevalence-attributable share capped at `0.001`; health mortality capped at `0.015`; mortality debt clamped to `[-0.999, 0.999]`; contact factor capped at `2` | `livestock-tick.ts#withinHerdMortalityFor`; `livestock-tick-helpers.ts#settleMortality`; `livestock-disease.ts#WITHIN_HERD_CONTACT_CAP` |
| Herd -> buyer/processor | Processor capacity per day | `processorDailyCapacity` scales to 0.6 of total head (>= largest herd, capped 500); slot ledger refuses an over-capacity load | `livestock-processing.ts#processorDailyCapacity`, `#processorSlotLedgerKey` |
| Wet grain -> bin/dryer/buyer | Wet-bin spoilage, mycotoxin, co-storage contagion, cumulative storage loss | mycotoxin index clamped `0..100`; spoilage rate `<= 1`; storage loss share capped `0.95`; co-storage share `0.25` capped at `25` points; at most `16` mate indexes | `drying.ts#mycotoxinRiskIndex`, `#wetBinSpoilageBu`, `#CO_STORAGE_CONTAGION_SHARE`, `#CO_STORAGE_CONTAGION_CAP_POINTS`; `market-system.ts#createMarketSystem` |
| Broken machine -> missed window | Breakdown hazard, wear, pause age, priority bump | `breakdownHazard` standalone cap `0.25`, uplifted total cap `0.6`; at most `5` wear points per tick; auto-cancel `21` paused days; overdue bump cap `7` |
| Water -> soil -> crop | Irrigation demand vs annual allocation; burst window | `usedMl <= annualLimitMl` invariant; burst repair window `21` crop-year days; soil water clamped between wilting point and field capacity by the kernels | `water-rights.ts#BURST_REPAIR_WINDOW_DAYS`, `#burstActive`; `state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState`; `spatial/kernels.ts#waterCellTick` |
| Air/drift -> neighbour | Complaint risk and standing debit | risk capped `0.9`; wind factor capped `1.5`; standing clamped `0..100`; complaint magnitude `0.5..1.5`; one debit per complaint record id | `community.ts#driftComplaintRisk`, `#clampComplaintMagnitude`, `#clampStanding`, `#complaintStandingDelta` |
| Shared people -> capacity | Fatigue, sleep debt, shift hours | fatigue `0..100`; sleep-debt readout capped at `100`; fatigue capacity floor `0.5`; daily shift cap `1.5x` | `scheduler/capacity.ts#CAPACITY_SLEEP_DEBT_CAP`, `#fatigueCapacityMultiplier`; `labor.ts#workerWithinDailyShiftCap` |
| Storage/finance -> NAV | Uncovered obligations; storage shrink | once per source and crop year (`settlement:uncovered:<source>:<year>`); NAV buckets must be safe integers; bankruptcy needs `insolventDays >= 3` or `5` negative-cash days with the line exhausted | `finance/obligations-night.ts#postUncoveredObligation`; `scoring.ts#bankruptcyReason`, `#computeNav` |

No instant arbitrary reset was found. `drying.ts#clearWetClockIfDry` clears the wet clock only once moisture reaches the catalog safe-storage ceiling; burst stamps clear only through the paid repair (`water-rights.ts#clearBurstFromField`); disease/quarantine clear only through recovery or a vet path. Each reset is either paid or earned by reaching a safe state.
