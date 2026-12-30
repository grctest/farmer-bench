# Gate 7 — Recoverable at real cost

**Status: Met (source-verified).** Each failure has a paid, bounded recovery through a registered tool; each
recovery posts once and leaves the ledger reconcilable. The spill-observation gap (F-06) weakens recovery
visibility but not cost.

## Recovery catalogue

| Failure | Recovery tool | Cost | Once-only mechanism |
|---|---|---|---|
| Overweight load | `haul_load` with fewer bushels, or `reschedule` outside the Feb–Apr frost window | no extra charge; freight re-quoted from the accepted bushels | — |
| No delivery booking | `schedule_delivery` | free booking; capacity-gated by `schedule_delivery` | booking item id |
| Truck breakdown | `repair_machine` (dealer/yard) or `manage_shop` (`open_repair_job`/`complete_repair_job`) | `repairQuoteCents` (or `dealerRepairQuoteCents`), `partsCents + labourCents`; downtime `repairDowntimeDays` | `repairLedgerOnceKey` (`ledger.ts`) |
| Breakdown repair pauses | machine `readyTick`; `repairResumeWorkOrderIds` resumes only the paused orders | — | `repairResumeWorkOrderIds` rewritten per job |
| Grounded truck (< 40) | `repair_machine` | quote from condition gain | `repairLedgerOnceKey` |
| Truck fire | `repair_machine` after `readyTick`; cleanup via `settleMachineFireCleanup` (`MACHINE_FIRE_CLEANUP_COST_CENTS` 4,500c) | repair quote + 4,500c cleanup; or `respond_to_incident` mitigation | `machine-fire-loss:<EV>` once-key + fire cleanup once-key |
| Machine spill | Night auto-settlement (`settleMachineSpills`) | containment 2,800c + cleanup `3,600 + 15×L` | `spill-contain:<machineId>:<onsetTick>`, `spill-cleanup:<machineId>:<onsetTick>` |
| Dry tank | `refuel` (yard tank or delivered) | delivered fuel price + 15c/L delivery + bulk tier | tank capacity cap 300 L |
| Service overdue | `schedule_maintenance` (Evening), or `manage_shop` service job | `machineMaintenanceCostCents` (floored at NAV uplift) | `NOTICE-MAINTENANCE-*`; `maintenanceScheduled` flag |
| Overdue tyres / calibration | `calibrate_equipment` | calibration cost from the tool | `calibrationDays` stamp |
| Cold start | `refuel` with winter diesel | delivered fuel price | `winterDiesel` stamp |
| Wet / moldy grain | `manage_storage` `dry_batch` / `aerate` | dryer fuel + fee | `dryerBatchOnceKey` |
| Pest-contaminated lot | `manage_storage` `bait` | `STORAGE_PEST_BAIT_COST_CENTS` 4,000c | structure bait stamp |
| Elevator rejection (severe moisture) | `manage_storage` `dry_batch` | dryer cost | `dryerBatchOnceKey` |
| Delivery window missed | none (booking removed); reputational/standing consequence persists | 8c/bu penalty posted to cash as a realized loss | booking removed from `scheduled[]` |
| Truck loss | `buy_machine` for `grain_truck_second` | 4,500,000c + 7-day lead time | `nextMachineId` |
| Alternative transport | `hire_contractor` service `hauling` (`haul_load` mapped enabling tool) | contractor quote | `bookContractor` weekly pool (60 crew-days base) — note: a hauling hire is recorded-only; grain still moves only through `haul_load` |

## Paid recoveries settled once

- `postLedgerEntry` with `onceKey` de-duplicates: `trailer-cleanout:<machine>:<y>:<d>` (unreachable as written,
  F-02), `spill-contain:*`, `spill-cleanup:*`, `machine-fire-loss:*`, `repairLedgerOnceKey`.
- `completeRepairJob` calls the same `repairMachine` used by the direct path and then clears `outOfService`, so a
  direct repair and a shop job cannot both charge for the same condition gain.
- `buy_machine` issues a unique `M-###` id; the second truck is a real asset, not a duplicated slot.

## Recovery that is incomplete

- Haul-path grain spill has no recovery tool and no cost (F-01).
- Trailer-bed cleanout has a priced recovery (`recordTrailerBedCleanout`, 5,000c) but is unreachable from the public
  surface (F-02).
- Machine-spill state is not readable after the Night notice (F-06).

Evidence class: **source-verified**.
