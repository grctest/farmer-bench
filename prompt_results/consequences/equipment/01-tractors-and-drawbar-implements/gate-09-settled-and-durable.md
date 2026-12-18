# Gate 9 - Settled and durable

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`,
`pragmatist`, 365 days. No probe authorized.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `repair_machine`, `manage_shop`, `schedule_maintenance`, `calibrate_equipment`, `refuel`, `lay_up_machine`, `sell_machine`, auction tools, `contain_spill`/`record_spill`. |
| Registration/availability predicate | Registered `M/A/E`; settlement is engine-owned inside handlers. |
| Handler | `machinery-repair.ts`; `machinery.ts`; `machinery-logistics.ts`; `machinery-auction.ts`; `shop.ts`. |
| Engine mutation | Ledger postings via `postLedgerEntry`/`postOnceKeyedLedgerEntry`/`postCappedLiabilityOnce`; state removals (machine) and writes. |
| Scheduler/Night caller | `machinery-system.ts` fire/spill/leak/service settlements; `labor-system.ts` -> `advanceIncidentsNight` for fire cleanup. |
| Persisted state | Posting journal with `onceKey`, account balances, machine marks, listing status. |
| Observation/alert | Settlement notices (`MACHINE_FIRE`, `FUEL_TANK_LEAK`, `REPAIR_COMPLETED`, `MAINTENANCE_COMPLETED`, `SPILL_CLEANUP_DEFERRED`). |
| Recovery action | Deferred cleanup retries next Night; repair retries refuse as already settled. |
| Buyer/disposal gate | Sale removes the machine and posts its book value once. |
| Ledger/NAV settlement | `ledger.ts#assertLedgerBalanced` enforces balanced postings and duplicate once keys; `scoring.ts#computeNav` prices cash + remaining machines. |
| Exact source symbol | `ledger.ts#postLedgerEntry` (lines 150-268), `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`, `#repairLedgerOnceKey`; `machinery-system.ts#settleMachineFireLoss`, `#settleMachineSpills`, `#applyYardTankLeak`; `emergency-response.ts#machineFireCleanupOnceKey`, `#settleMachineFireCleanup`. |
| Evidence class | source-verified |

## Once-key inventory for this asset group

| Path | Once key |
|---|---|
| Repair | `repairLedgerOnceKey(machineId, jobId:condition:gain)` |
| Night fire loss | `machine-fire-loss:<fireEventId>` |
| Fire cleanup | `machine-fire-cleanup:<fireEventId>` |
| Pivot fire exposure | `pivot-fire-exposure:<eventId>` |
| Machine spill cleanup | `spill-cleanup:<machineId>:<onsetTick>` |
| Yard tank leak | keyed by tank and day (`postFuelTankLeakCostOnce`) |

Duplicate completion hooks: a completed order keeps `lastMachineId`, so the
machinery pass prices its final tick once; `hasCombineLossApplied` guards the
combine lot; `isRepairDuplicate`/`hasLedgerOnceKey` guard repair; `completeRepairJob`
refuses an already-complete shop job. Replay of a whole day re-reads the ledger
and refuses the same once keys.

## Gap: double fuel expense

For a machine with an onboard tank, `refuel` already posts
`fuel_expense` debit / `inventory` credit for the litres put in the tank
(`machinery-logistics.ts` lines 1079-1098). When those litres are burned,
`scheduler/index.ts#postWorkOrderCosts` posts a second `fuel` debit and a
second `inventory` credit for the same litres (regime branch, lines 2145-2197),
while `machinery-system.ts` only reduces `fuelTankL`. The result is two expense
debits and two inventory credits for one litre, with no cash effect (F-01-06).
This is a settlement defect, not a NAV mint: cash is unchanged, but P&L and the
inventory account are wrong.

## Verdict: PARTIAL (source-verified)

Once-key discipline is strong and balanced postings are asserted. The
fuel-expense double post is a real settlement defect in the same chain.
