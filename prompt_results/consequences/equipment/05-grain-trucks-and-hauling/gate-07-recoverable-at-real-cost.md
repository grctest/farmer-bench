# Gate 7 - Recoverable at real cost

Run identity: seed 1, standard (`realism_v1`), full observability, baseline,
standard difficulty, pragmatist, 365 days. Opening scenario `standard`. No runtime probe.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | split/re-haul via `haul_load`, thaw wait + `resume_work_order`, `repair_machine` (`vendor`, `express`, `conditionGain`), `refuel` (`machineId`, `litres`, `source`), `buy_machine grain_truck_second`, `hire_contractor` (hauling recorded-only), `manage_storage` (`dry_batch`, bait), `sell_machine`, `manage_shop` repair jobs |
| Registration/availability predicate | phases `M/A/E`; yard repair needs an employed hand or owner; second truck leads 7 days; contractor gated by external labour |
| Handler | `.../machinery-repair.ts#repairToolEntries`; `.../machinery-logistics.ts#refuelToolEntry`; `.../machinery.ts#machineryToolEntries`; `.../logistics.ts#haul_load`; `.../machinery/hire-contractor.ts` |
| Engine mutation | `src/farmbench/engine/machinery.ts#repairMachine`, `#machineRepairQuote`, `#readyTickAfterDays`; `#refuelTank`; `#recordTrailerBedCleanout` (uncalled) |
| Scheduler/Night caller | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` resumes the persisted `repairResumeWorkOrderIds`; Night spill/dryer settlement |
| Persisted state | machine condition, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`, fuel tank/grade, inventory parts, ledger |
| Observation/alert | repair quote fields (`partsCents`, `labourCents`, `days`, `vendor`), `INSUFFICIENT_CASH` with `borrow_operating_line`, `PARTS_UNAVAILABLE`, `FUEL_RESERVE_LOW`, `SPILL_CLEANUP_DEFERRED` (unreachable) |
| Recovery action | every listed action above |
| Buyer/disposal gate | post-repair resale quote rises from the same basis; sale refuses in-use/leased/liened units |
| Ledger/NAV settlement | repair `repairs` debit, `cash` credit labour, `inventory` credit parts, once key; refuel `fuel_expense`/`cash` or `inventory` |
| Exact source symbol | `src/farmbench/engine/machinery.ts#machineRepairQuote`, `#repairQuoteCents`, `#repairDowntimeDays`, `#repairPartsDelayDays`, `#auctionSettlement`; `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob` |
| Evidence class | source-verified |

## Recovery economics (source-derived)

| Recovery | Cost | Bound / once-only |
|---|---|---|
| Split load | second freight bill (`distanceKm * loads * 185c/km`); first freight not refunded | each haul order posts once |
| Thaw wait | idle days, wet-holding clock keeps advancing | spring axle limit only months 2-4 |
| Dealer repair | current-resale-scaled labour + parts delay (0/5/2 days) + 2-4 day base; express +50% and -1 day | `repairLedgerOnceKey` with workshop job id, condition and gain |
| Yard repair | half labour + stocked spare part + 4 crew hours + skill gate | same once key |
| Refuel | yard stock value or pump price + 20c/L premium | tank capped at 300 L |
| Second truck | 4,500,000c new (or 2,362,500c used) + 7-day lead | one equipment id, generated `M-<n>` id |
| Custom haul | contractor cost + standing; **recorded-only, grain does not move** | `RECORDED_ONLY_CONTRACTOR_SERVICES` |
| Dry/bait | dryer fuel + commercial fee, or bait cost | dryer `dryerBatchOnceKey` |
| Trailer cleanout | **not reachable** - no `clean_trailer_bed` tool and no bed writer | n/a |

## Verdict

**Partially functional.** Repair, refuel, drying, pests, second truck and sale are
reachable, bounded and posted once. Trailer cleanout and spill containment/cleanup
are documented recoveries with no public action; custom hauling does not move grain.
