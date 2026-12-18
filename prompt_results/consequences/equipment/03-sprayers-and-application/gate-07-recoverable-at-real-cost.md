# Gate 7 - Recoverable at real cost

Evidence class: **source-verified**. Runtime not probed.

## Trace

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `manage_sprayer` clean/rinsate/notify/inventory (93.1); `calibrate_equipment` (69); `repair_machine` (46); `manage_shop`; `lay_up_machine` (72.8); `unlay_machine` / `draw_machine_from_layup`; `hire_contractor` (72); `buy_machine`/`lease_machine`; `sell_machine` (45); `pledge_collateral` (21.8) |
| Registration/availability predicate | `availableToolsForState`; `manage_sprayer clean/rinsate` needs the machine registered; repair needs a delivered, owned machine; calibration refuses a laid-up machine or a freezing day |
| Handler | `sprayer-hygiene.ts` actions; `calibrateToolEntry`; `repairToolEntries`; `layUpToolEntry` |
| Engine mutation | `cleanSprayer`, `disposeRinsate`, `inventoryPesticide`, `notifyPollinators`; `machine.calibrationDays`; `repairMachine`; `laidUp`/`sprayerLayUp` |
| Scheduler/Night caller | `createMachinerySystem` (`applyMachineLayUp`, `runScheduledMaintenance`, repair completion), `createSchedulerSystem` (order resumes) |
| Persisted state | Hygiene seam, calibration stamps, machine condition/outOfService/readyTick, lay-up stamps, ledger |
| Observation/alert | Tool result `costCents`; `NOTICE-LAY-UP`, `SPRAYER_BOOM_DRAINED`, `REPAIR_COMPLETED`, `NOTICE-SERVICE-DUE`, `SPILL_CLEANUP_DEFERRED` |
| Recovery action | The list above; contractor spray is an alternate route that skips the owned machine |
| Buyer/disposal gate | Sale/auction/collateral price machine condition; crop sale prices grade |
| Ledger/NAV settlement | Cleanout 4,000c to `crop_protection`/cash; rinsate 1,500c (+25,000c fine if detected) to `crop_protection`/cash; lay-up 8,500c to `repairs`/cash; repair parts+labour; calibration posts no cash, only worker pay |
| Exact source symbol | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`; `src/farmbench/engine/machinery.ts#machineRepairQuote` |
| Evidence class | source-verified |

## Pricing of each recovery

| Recovery | Cost | Once-only? | Evidence |
|---|---|---|---|
| Calibrate sprayer | 1 worker hour (pay/fatigue only) | Per kind stamp; can repeat but replaces the stamp | `calibrateToolEntry`; `CALIBRATION_WORKER_HOURS` |
| Cleanout | 4,000c | **No** - a second clean charges again even with nothing to clean | `cleanSprayer` lines 585-641 |
| Legal rinsate | 1,500c | Yes - one per machine/day, `ALREADY_CONTAINED` on replay | `disposeRinsate`; `rinsateRecordIdFor` |
| Illegal rinsate | 1,500c + seeded 25,000c fine | Yes, same id guard | `disposeRinsate` |
| Repair | Engine quote (parts+labour), downtime days, express +50% | Yes - `REPAIR_ALREADY_PENDING`; ledger once key | `repair_machine`; `repairLedgerOnceKey` |
| Shop job | Parts + bay hours | Yes per job id | `shop.ts#openRepairJob`, `#completeRepairJob` |
| Winter lay-up | 8,500c | Per machine-year via lay-up protection | `applyMachineLayUp`; `layUpProtectionActive` |
| Disposal of damaged output | Grade discount / refusal at sale | Lot settlement once | `market-sale-paths.ts#settledLotPriceCents` |
| Replacement | Catalog purchase/lease | Per acquisition order marker | `machinery.ts` buy/lease |

## Bounds and gaps

- Recovery is bounded: cleanout and rinsate are capped by the record caps,
  repairs by condition 100, lay-up by protected-year stamps.
- `MAX_RINSATE_RECORDS` (24), `MAX_STORAGE_RECORDS` (24) and
  `MAX_POLLINATOR_NOTICES` (12) are run-lifetime and never pruned, so after
  the cap the corresponding paid recovery is permanently refused
  (`RECORD_CAP_EXCEEDED`) - see F-03-13.
- Cleaning one machine clears only that machine's contamination
  (`cleanSprayer` recomputes `contaminationByField` from all remaining
  machines): the isolation is correct, but a repeated clean is not idempotent
  in cash (F-03-15).

**Verdict: Partially functional.** Every recovery exists and is priced once
except repeated cleanout and the cap-locked paths.
