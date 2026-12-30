# Gate 9 — Settled and durable

**Evidence class: source-verified.**

## Ledger and NAV settlement

| Event | Posting | Amount / key | Source symbol |
|---|---|---|---|
| Spray chemical consumption | `crop_protection` debit / `inventory` credit (+ `accounts_payable` credit on over-application shortfall) | lot value (scaled) + shortfall | `crop-operations.ts#applySprayWorkOrderCore` |
| Calibration over-application waste | `crop_protection` debit / `cash` credit, once per order-day | `extraL × unitCents` | `machinery-system.ts#applyCalibrationConsequences` |
| Cleanout | `crop_protection` debit / `cash` credit | 4000c | `sprayer-hygiene.ts#cleanSprayer` |
| Rinsate disposal | `crop_protection` debit / `cash` credit | 1500c (+25000c fine) | `sprayer-hygiene.ts#disposeRinsate` |
| Pesticide storage | `crop_protection` debit / `cash` credit | 1200c/L (catalog unit price) | `sprayer-hygiene.ts#inventoryPesticide` |
| Lay-up | `repairs` debit / `cash` credit | `MACHINE_LAY_UP_COST_CENTS` | `layUpToolEntry` |
| Fire loss (condition write-down) | `losses` debit / `cash` credit, once keyed | resale delta | `settleMachineFireLoss` |
| Fire cleanup | `losses` debit / `cash` credit, once keyed | 4500c | `emergency-response.ts#settleMachineFireCleanup` |
| Spill contain / cleanup | `losses` debit / `cash` credit, once keyed per onsetTick | 2800c + (3600c + 15c/L) | `settleMachineSpills` |
| Repair | `repairs` debit / `cash` credit (dealer) or parts/crew (yard) | `repairQuoteCents` | `repairToolEntry`, `shop.ts` |
| Routine service | `repairs` debit / `cash` credit at Night | `machineMaintenanceCostCents` | `machinery-system.ts#runScheduledMaintenance` |
| Drift complaint | reputation/standing + compliance violation (not cash) | — | `community.ts#recordDriftComplaint` |
| Compliance violation | `recordViolation` (inspected later) | — | `compliance.ts#recordViolation` |
| Jobs / shop | `openRepairJob` / `completeRepairJob` charge the batch through the same repair quote | — | `engine/shop.ts` |

## Invariants and once-only guarantees

- `postLedgerEntry` always balances (`debit === credit`) — every sprayer posting supplies matched legs.
- `onceKey` guards: `spill-contain:<machineId>:<onsetTick>`, `spill-cleanup:...`, `machine-fire-loss:<fireEventId>`, `machine-fire-cleanup:<fireEventId>`, and `NOTICE-SPRAY-CALIBRATION-...` per order-day prevent double-charging on replay.
- `settleMachineSpills` / `settleMachineFireCleanupsAtNight` return state unchanged if no change.
- `repair_machine` sets `outOfService` and `readyTick` once; `REPAIR_ALREADY_PENDING` blocks a re-quote.
- `cleanSprayer` posts `pay()` only when `costCents > 0`.
- `builtStartingState` invariant confirms `resaleValueCents ≤ catalog anchor` after recompute.

## NAV

- `computeNav` reads machinery resale from `resaleValueCents`, which is recomputed by `withRecomputedResale` on every condition write (`applyMachineWear`, `applyMachineFireDamage`, `repairMachine`, cold exposure). So a write-down propagates to NAV in the same tick.
- `forcedLiquidationNav` applies `FORCED_LIQUIDATION_HAIRCUTS` over the same asset base; a lower condition reduces both marks.
- `scoreFarmRun` returns computed NAV; the basis reconciles via `reconcileNavBreakdown` (existing engine tests, not run here).

## Durability concerns

- `settleMachineSpills` posts directly with `postLedgerEntry(... onceKey)` rather than `course` check on all legs before writing; both legs are keyed and guarded, so replay is idempotent.
- **Sale clears residue** (`releaseSprayerRegistration`) — durability boundary for the anti-laundering test, not a settlement double-count.

## Outcome

**Met** for settlement and NAV consistency; the residue/sale erasure caveat belongs to gates 5/8.
