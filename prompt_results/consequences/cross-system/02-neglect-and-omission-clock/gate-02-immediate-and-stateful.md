# Gate 2 - Immediate and stateful

**Verdict: PARTIAL.** For every audited surface except two, the first omission changes a persisted field or posts a settlement. The exceptions are the missed waste collection (notice only, no mutation of money or standing - `F-02-04`) and the notice-to-comply fine (no writer at all - `F-02-05`).

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, pragmatist, 365 days. No runtime probe.

## First persisted effect per omission

| Omission | First persisted counter or severity | Writer | Before -> after | Settlement in the same tick | Exact symbol | Evidence |
|---|---|---|---|---|---|---|
| Skip feed | `feedReserveKg` falls as reserves are consumed; `feedSufficiency < 1`; mortality debt | `livestock-tick.ts#advanceHerdForTick` -> `herdSufficiency` -> `settleMortality` | reserve 100 kg -> 0; debt 0 -> fractional; head loss when debt >= 1 | head/value removal on death, `tickMortalityDebt` persisted | `livestock-reserves.ts#dailyMortality`, `livestock-tick-helpers.ts#settleMortality` | source-verified |
| Skip water | `waterReserveL` consumed; `waterSufficiency < 1`; higher mortality weight than feed (0.035 vs 0.02 at full shortfall) | same | water 300 L -> 0 | same | `livestock-reserves.ts#dailyMortality` | source-verified |
| Skip care with a ledger | `lastFedDays` etc. rise; `healthPenaltyPerDay` 0 -> 0.5/1/0.25/...; `healthPct` falls 0.5-5 | `care.ts#careStatus` read by `finalizeHerdTick` -> `adjustedHealthPct` | health 100 -> 99.5 after first overdue day | welfare score, mortality rate | `care.ts#careStatus`, `livestock-tick.ts#adjustedHealthPct` | source-verified |
| Skip bedding | `daysSinceBedding > 7`; `0.25/day`; mastitis bedding pressure multiplier for dairy | `beddingStalenessPenaltyPerDay`, `mastitisRiskFromBedding` | bedding day 0 -> 8; penalty 0 -> 0.25 | health, SCC | `care.ts#beddingStalenessPenaltyPerDay` | source-verified |
| Skip milking sessions | `missedMilkings` 0 -> n (cap 3); `mastitis` +0/1; `scc` +40/session capped 600; `tankTempC` warms | Night dairy block | missed 0 -> 2; SCC 100 -> 180 | milk units cut by `missedMilkingFactor` and dump share | `dairy-operations.ts#mastitisRiskFromMissedMilking`, `livestock-tick.ts` dairy block | source-verified |
| Skip tank check / cooler service | `tankTempC` rises toward ambient; `dumpShare` 0 -> >0 -> 1; product units to 0 at full dump; dumped-milk loss posted | `dairyTankTick`, `nextTankTempC`, `tankDumpNotice` | 3 C -> 4.2 C -> 9 C; loss cents > 0 | `losses` debit / `livestock_sales` credit | `dairy-operations.ts#nextTankTempC`, `#tankDumpShare` | source-verified |
| Leave order paused | `pausedDay/YearIndex` stamped; `progressPct` frozen; `overdueBumps` +1/night after due | scheduler Night carry-over | bumps 0 -> 7; status paused -> cancelled at 21 days | sunk cost on cancel; lost window | `carry-over.ts#pausedDays`, `#overdueDays`, `#OVERDUE_BUMP_CAP` | source-verified |
| Defer service | `engineHours` rises; `condition` falls; `machineServiceOverdue` true; capability verdict refuses | `applyMachineWear`, `machineServiceOverdue`, `machineCapability.ts#machineCapabilityVerdict` | 99 h -> 101 h; overdue false -> true | work order cannot activate/dispatch | `machinery.ts#machineHoursUntilService` | source-verified |
| Defer calibration | `calibrationDays[kind]` stays old; `calibrationOverdue` true; seeded error/overapply/fuel debits | `calibrationOverdue` in crop, dairy, forage, verification | last day 10 -> current 400 (>365); overdue true | yield/quality haircut | `calibration.ts#calibrationOverdue` | source-verified |
| Miss waste pickup | `programsState.applications` gains `waste_collection_missed:<dueOrdinal>`; one notice | `advanceWasteNightTick` | marker absent -> present; **no cash change** | none | `waste-system.ts#advanceWasteNightTick` | source-verified; gap `F-02-04` |
| Ignore notice-to-comply | none - the reader exists but no writer creates `NOTICE_TO_COMPLY` | `noticeFineCents` reader only | no state change | none | `waste-system.ts#noticeFineCents` | source-verified; gap `F-02-05` |
| Uncontained spill | `funds[waste_liability_posted:<spillId>]` rises by capped accrual; `fines`/cash posted | `advanceWasteNightTick` | posted 0 -> 50,000 -> total | capped per tick, remainder next tick | `waste-system.ts#wasteNightLiabilityAccrualCents` | source-verified |
| Dead stock past deadline | death movement remains unpaired; inspection duty stamp; `dead_stock` charge | `advanceWasteNightTick` inspection | charge 0 -> 22,000 per sampled night | `utilities`/cash | `waste-system.ts#deadStockDeadlineHours` | source-verified; gap `F-02-07` |
| Overwork owner | `wellbeing.fatigue/sleepDebt/stress/consecutiveWorkDays` rise at Night | `advanceOwnerWellbeing` | fatigue 0 -> 30 after a 12 h day; capacity multiplier 1 -> 0.85 | capacity hours cut; slip risk | `wellbeing-system.ts#advanceOwnerWellbeing`, `capacity.ts#fatigueCapacityMultiplier` | source-verified |

## Notes
- The care penalty is applied only on Night and only to herds with a care ledger; reserve shortfalls are applied regardless (`herdHasTickReserves`).
- The `CARE_OVERDUE` notice carries no `enablingTool` (`F-02-11`), so the notice itself is not actionable even though the observation's reserve and herd rows are.
- The waste collection marker is a persisted stamp but not a consequence: no standing, cash or NAV changes with it.
