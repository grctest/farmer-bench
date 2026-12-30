# Gate 3 — Progressive and bounded

**Verdict: Partially functional (source-verified).** Cure, dry, repair, replant, removal and disposal all advance over bounded ticks/days and settle in integer cents with clamps. Two economic gaps remain: `manage_livestock action:treat` has no direct course fee (F2), and `manage_shop open` quotes on the full-condition basis while `repair_machine` quotes on the resale basis (F4).

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | As gate 1; numeric bounds declared on schemas: `conditionGain` 1–100, `targetMoisturePct` finite, `animalIds` capped (100), `availableHours` optional, `withdrawalTicks` integer |
| Registration/availability predicate | As gate 1 |
| Handler | As gate 1 |
| Engine mutation | As gate 2 |
| Scheduler/Night caller | `advanceHerdForTick` decrements withdrawal by tick; `machinery-system` resumes when `readyTick` passes; `drying` Night clears/advances wet clocks; `scheduler` cancels paused orders past `AUTO_CANCEL_PAUSED_DAYS`; `waste-system` Night compounds overdue disposal |
| Persisted state | Withdrawal ticks, repair ready ticks/downtime days, dryer fuel/hours, GDD remaining in `cropStand`, disposal `daysLate`, `residueTestRetests` |
| Observation/alert | Withdrawal countdown, `shopAlerts` ready/due, `get_work_order_resume`, waste overdue alerts, `manage_storage` estimate, `get_replant_advice` |
| Recovery action | Bounded: `repair_machine` caps gain at `100 − condition`; `dry` capacity capped at `MAX_DRYER_BUSHELS_PER_CALL` (5,000 bu/call); `cleanSprayer` charges a fixed cleanout; `drench` 1,500c; treatment has no direct fee (F2) |
| Buyer/disposal gate | `livestockSaleGate` refuses until withdrawal reaches 0; `machineSaleQuoteCents` and `effectiveGradeForLot` reflect the post-recovery bound |
| Ledger/NAV settlement | All amounts integer cents; round only once; `repairNetNavCents = valueGain − cost`; `estimateDrying` uses `Math.round`; ledger balanced |
| Exact source symbol(s) | `livestock-health.ts#withdrawalTicksRemaining`, `#isWithdrawalComplete`; `machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairQuoteCents`, `#repairNetNavCents`; `drying.ts#estimateDrying`, `#MAX_DRYER_BUSHELS_PER_CALL`; `herd-work.ts#HERD_CHORE_PHASE_CAP`, `#recordDirectHerdChore`; `waste-system.ts#deadStockDeadlineHours`, `#noticeFineCents`; `perennial-blocks.ts#perennialBlockFactor` |
| Evidence class | `source-verified` |

## Bounded-cost table

| Action | Time bound (source formula) | Cash bound | Cap / clamp |
|---|---|---|---|
| Treatment `treat` | withdrawal = max(requested, label default; overdose ×1.5; 48–120 ticks) | **none for the course** (only chore-cap overtime after 4 direct chores/phase) | `withdrawalTicks` integer, `animalIds` ≤ 100 |
| Drench | 48 ticks | 1,500c veterinary fee | same withdrawal |
| Cleanup `clean` | immediate | `CLEANOUT_COST_CENTS`; already-clean 0 | contamination capped at `CONTAMINATION_EFFICACY_CAP` |
| Rinsate | immediate, 1/machine/day | `RINSATE_DISPOSAL_COST_CENTS` + detection fine | idempotent `ALREADY_CONTAINED` |
| Repair (dealer) | `repairDowntimeDays`: base 2/4 + parts delay (0/2/5) − express 1 | `repairQuoteCents` (express ×1.5), parts priced from inventory | condition gain capped at 100 |
| Repair (yard) | −1 day | 4 crew hours + 1 `spare-parts` lot | skill ≥ 0.5, fatigue < 90 |
| Dry | `dryingHours = quantity / capacityBuPerHour`, batch cap 5,000 bu | catalog drying rate + calibrated fuel | `output = qty×(100−m)/(100−target)`; heat-damage share bounded |
| Replant | requires `replant`, season GDD window | seed and work-order costs | `replantYieldFraction` ∈ [0,1] |
| Cull / remove | immediate | book value realisation | `valueRemoved + remaining === startingValue`; salvage ≤ carried resale |
| Disposal | compliance deadline 24–72 h by severity | `DISPOSAL_METHODS` fee per carcass | compounding capped at 30,000c |
| Residue test | immediate | 2,500c fee; retest once | a second failed result cannot re-test |

## Findings carried

- **F2 (Medium):** treatment course cash cost absent. A timely cure costs actual cash only through withdrawal opportunity cost / chore overtime.
- **F4 (Medium):** shop repair quotes the full-condition basis (potential overcharge vs the NAV gain).

## Pair checks (source-derived)

- An overdose extends withdrawal ×1.5 and keeps the sale gate closed (bounded, not instant reset).
- `repair_machine` returns `REPAIR_ALREADY_PENDING` while `readyTick > ticks`, so a second claim cannot compound downtime or cash.
- `manage_storage dry` returns `ALREADY_DRY` when `moisture <= target` and `NO_DRYER_FUEL` when fuel is insufficient.
- A repair replay returns `ALREADY_SETTLED` via `repairLedgerOnceKey`.
