# Stage 5 - Health and biosecurity

**Verdict: partial.** Varroa growth, the treatment window, the 56-day withdrawal, queen failure, queenless decline and the 25-day requeen are all advanced from persisted state by the daily tick, and a caller cannot self-report mite load or queen status. Two defects remain: a requeened colony keeps a permanent population-recovery cap (HB-04), and Varroa never removes a colony record - a crashed colony sits at 0 health indefinitely (HB-15).

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Mite start / growth | `apiary.json` `starting_mite_level:0.1`, `daily_mite_growth:0.001`; `bees.ts#MITE_SEASONAL_GAIN:26`, per-tick /4 at `bees.ts:1305-1320` | source-verified | season-weighted growth, peaking around day 190 (`apiary-quality.ts#VARROA_BROOD_PEAK_DAY:190`, spread 70) |
| Treatment window | `apiary-quality.ts#varroaGrowthFactor`, `#varroaTreatmentGrowthFactor` (`VARROA_TREATMENT_WINDOW_DAYS:42`, share 0) | source-verified | growth suppressed while a treatment is inside 42 days; fed from `miteTreatment.startedAtTick` in the tick
| Treatment action | `registry-livestock-bees-actions.ts#manageBeesTreat` | source-verified | requires mite-treatment lot; honey present requires `force`; posts chemical/inventory; sets `miteTreatment`, `honeyWithdrawalUntilTick = ticks + (42+14)*4` |
| Withdrawal | `apiary.json` `mite_post_treatment_withdrawal_days:14`; 56 days total = `CALIBRATED_APIARY.varroaWithdrawalDays`; sale hold `src/farmbench/engine/food-safety.ts#apiarySaleBlocked`, `#lotHoldActive` | source-verified | honey sale blocked; lot hold stamped at harvest
| Efficacy | `apiary.json` `mite_immediate_efficacy:0.83`, `mite_cumulative_efficacy:0.92`; knockdown in tool and at `bees.ts:1414-1448` | source-verified | immediate at tool; cumulative at day 42
| Mite damage gate | `bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD:0.5`; `MITE_HEALTH_DEBIT_PER_TICK:0.5` | source-verified | health -0.5/tick above gate, +1/tick at/below |
| No colony death from mites | `bees.ts#updateColony` - mortality is baseline or queenless only | source-verified | health floors at 0, record survives (HB-15) |
| Queen failure | `apiary.json` `annual_queen_failure_probability:0.175`; checkpoints day 30/120/240 morning, `1-(1-0.175)^(1/3)` per checkpoint, seeded `apiary` stream | source-verified | persisted `queenStatus:'queenless'` |
| Queenless decline | `queenless_population_loss_per_week:0.075` converted per tick at `bees.ts:1177-1178` | source-verified | 7.5%/week compounded
| Requeen | `registry-livestock-bees-actions.ts#manageBeesRequeue`; `requeening_recovery_days:25`; `queen_population_recovery_rate_per_day:0.02` | source-hedged | only queenless; sets `recovering`, `requeenUntilTick`, `queenPopulationRecoveryCap:20000`; status flips at the deadline, cap is never cleared (HB-04)
| Caller self-report | `manageBeesStanding` rejects caller counters; `manageBeesGrade` rejects moisture/purity/residue labels | source-verified | ignored and echoed
| Invariants | `invariants-livestock.ts:566-624`, `:662-759` | source-verified | health 0..100, mite 0..1, queen/recovery pairing, treatment shape
| Observation | `apiaryAlerts` mite alert with damage-gate text; `miteDynamics` in both apiary reads | source-verified | disclosed

## Complete trace

- **Tool/schema.** `manage_bees action=treat` (colonyId, inventoryLotId, force), `action=requeen` (colonyId, inventoryLotId), `get_bee_treatment_guard` (`src/farmbench/tools/livestock/bees.ts#beesToolEntries`, order 41, phase `*`).
- **Handler.** `manageBeesTreat`, `manageBeesRequeue`, treatment-guard invoke.
- **Engine mutation.** `miteTreatment`, `colony.miteLevel`, `honeyWithdrawalUntilTick`, `colony.chemicalResidueViolation` (forced), `buyerStanding` (forced), `queenStatus`, `requeenUntilTick`, `queenPopulationRecoveryCap`, `colony.population`.
- **Scheduler/Night caller.** `bees.ts#createApiarySystem` every tick (queen checkpoints, mortality, mite growth, treatment expiry, recovery).
- **Persisted state/invariants.** `miteTreatment` fields bounded; `queenStatus==='recovering'` iff `requeenUntilTick` present; `honeyWithdrawalUntilTick` bounded.
- **Observation.** Mite alert, queenless alert, withdrawal alert; `get_apiary_quality` publishes `miteDynamics`, `varroaSeasonFactor`, `queenStatus`, `honeyWithdrawalActive`.
- **Ledger/NAV.** Treatment posts chemical/inventory; forced condemnation posts losses/inventory; requeen posts veterinary/inventory; honey-grade NAV reflects taint/residue.

## Stage findings

- **HB-04 (Medium):** `queenPopulationRecoveryCap` persists after recovery, so a requeened colony regrows 2%/day forever until 20,000 and stays pinned there despite mortality.
- **HB-15 (Medium):** Varroa damages health but never zeroes or removes the colony record; a 0-health colony keeps its 30-colony slot.
