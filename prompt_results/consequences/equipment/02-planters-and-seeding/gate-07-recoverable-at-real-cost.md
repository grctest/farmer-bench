# Gate 7 - Recoverable at real cost

Are calibration, cleaning, repair, parts, reseed/replant and replacement reachable, bounded
and charged once without free full-value restoration?

## Trace record

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `calibrate_equipment`, `clean_implement`, `repair_machine`, `manage_shop` (order parts / open / complete), `plant_field` (`replant: true`), `buy_machine`/`lease_machine`, `lay_up_machine`/`unlay_machine`/`draw_machine_from_layup`, `respond_to_incident` **[source-verified]** |
| Registration/availability predicate | phase `M/A/E`; `calibrationKindsForMachine`; repair vendor/skill/fatigue gates; shop bay and parts bounds |
| Handler | `tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#cleanImplementToolEntry`; `tools/registry/machinery-repair.ts#repairToolEntries`; `engine/shop.ts` |
| Engine mutation | `calibrationDays[kind]`, `lastCleanout*`, machine condition/outOfService/readyTick/repairResumeWorkOrderIds, new stand on replant |
| Scheduler/Night caller | `engine/machinery-system.ts#completeReadyRepairs`, `#runScheduledMaintenance`; `engine/shop.ts#completeRepairJob` |
| Persisted state | calibration stamps, repair job fields, shop jobs/parts, new machine records, new stand |
| Observation/alert | repair quote, downtime days, parts status, `REPAIR_COMPLETED`, maintenance notices |
| Recovery action | recalibrate, clean, repair, order parts, service, replant, replace |
| Buyer/disposal gate | repaired machine still valued at condition/hours; auction/sale |
| Ledger/NAV settlement | `repairs`/`cash`/`inventory` postings; once keys for repair and spill cleanup |
| Exact source symbol | `engine/machinery.ts#machineRepairQuote`; `tools/registry/machinery-repair.ts#repairToolEntries` |
| Evidence class | source-verified |

## Recovery comparison

| Recovery | Cost | Time | Once-only guard | Real effect |
|---|---|---|---|---|
| Recalibrate planter | 1 worker hour (hired pay) | immediate | none - a repeat same day re-stamps and re-charges hired hours | clears the 12% seed error at completion |
| Clean implement | 2,500c + 1 worker hour | immediate | **none** - a repeat same day charges again | only writes `lastCleanout*`/`foulingPct`; no settlement reads it |
| Repair machine | condition-gain quote (current resale basis), parts | 1-5+ days, peak/express | `hasLedgerOnceKey(repairLedgerOnceKey(...))` | restores condition, pauses then resumes persisted orders |
| Routine service | condition-gain quote | Night | service resets hour/odometer clocks | clears the `DUE_SERVICE` binding block |
| Replant | new seed + fuel/wear | new order | new work order settles once | replaces a failed stand, bounded by remaining GDD |
| Replace planter | catalog price/lease + T2 qualification | 21/28 days | duplicate-equipment refusal | new capacity |
| Winter lay-up | 8,500c | Night | year stamp | cold-exposure exemption; removes capacity |
| Draw from lay-up | 0c | immediate | `ALREADY_DRAWN_OUT` | returns capacity; **strictly dominates paid `unlay_machine` (8,500c)** |
| Fire cleanup | 4,500c + repair quote | incident deadline | per-fire once key | restores a burned machine |

## Gate-specific proof

- Repair is priced from the machine's current resale basis and restores through the same
  condition writer as NAV, so a repair is loss-making rather than a full-value mint.
- Replant is a fresh, fully priced order; it cannot mint seed, crop or cash.
- The cleaning and lay-up pairs are the weak points: `clean_implement` has no consequence
  consumer and no once guard, and `draw_machine_from_layup` makes the paid `unlay_machine`
  dominated.
- The auction outlet can realise above the carrying mark (see Gate 8), which is a
  full-value-restoration bypass in economic terms.

**Verdict: Partially functional.** Calibration, repair, service, replant and replacement are
reachable and priced; cleaning has no consequence, lay-up has a dominated paid path, and the
auction outlet can recover more than the carrying value.
