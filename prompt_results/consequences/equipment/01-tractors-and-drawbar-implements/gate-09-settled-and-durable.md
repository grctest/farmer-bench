# Gate 9 — Settled and durable

Fuel, repair, storage, crop-sale, receivable, liability and machinery NAV must
post once and survive snapshots, replay and year rollover.

**Gate verdict: PASS for the live postings; PARTIAL for the un-once-keyed
automatic lay-up.**

## Posting inventory (source-verified)

| Leg | Posting | Once guard | Durability |
|---|---|---|---|
| Work-order fuel + wear | `fuel`/`inventory` or cash; `repairs`/cash | per progressed pass (no duplicate within a tick; costs posted from `result.progressed`) | journal + snapshot |
| Repair | `repairs` debit = parts + labour; cash credit labour; inventory credit parts | `repairLedgerOnceKey(machineId, workshopJobId:condition:gain)` checked before any write | journal |
| Fire loss | `losses`/cash, amount = resale before−after | `machine-fire-loss:<eventId>` | journal |
| Fire cleanup | `losses`/cash 4,500 | `machine-fire-cleanup:<eventId>` | journal |
| Spill cleanup | `losses`/cash quote | `spill-cleanup:<machineId>:<onsetTick>` | journal (unreachable) |
| Yard tank leak | balanced containment/cleanup entry | per tank and day via `postFuelTankLeakCostOnce` | journal |
| Deferred upkeep accrual | `repairs`/cash daily | per (year, day, phase) marker + annual cap | journal + `programsState.funds` markers |
| Lay-up (tool) | `repairs`/cash 8,500 | year stamp prevents same-year repeat |
| Lay-up (automatic Night) | `repairs`/cash 8,500 per machine per Night when unprotected | **no once-key**; `layUpYearIndex` stamp only until a free draw-out clears it | journal |
| Machine sale | cash debit proceeds; equipment credit book; other_income or equipment_disposal_loss | sale removes the machine so a replay finds no machine | journal + machine removal |
| Auction settlement | cash, commission, transport, gain/loss | listing status transitions to sold | journal + listing |

## Replay / duplicate hooks

- Scheduler completion applies field effects exactly once per order; zoned
  operations commit per zone with idempotent commit bits
  ([[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]]).
- Machinery wear reads `lastProgressTick === clock.ticks`, so a replayed phase
  with an unchanged order cannot re-wear.
- `completeReadyRepairs` clears the resume list and `readyTick` in the same
  write, so a replay cannot resume or charge twice.
- **F5:** the automatic lay-up has no once-key. After `draw_machine_from_layup`
  clears the stamps, the next Night in freezing season posts 8,500c again for
  the same machine and winter. It also posts without checking cash, so it can
  drive the cash balance negative; `applyEffects` has no funds gate.

## NAV reconciliation

NAV sums `resaleValueCents` ([[src/farmbench/engine/scoring.ts#collectRawSums]]).
Every condition write routes through
[[src/farmbench/engine/machinery.ts#withRecomputedResale]], so the machine bucket
and the sale quote use one basis. The fire loss cash debit equals the resale
write-down, so NAV falls once by condition and once by cash for the same event
(the cash loss is the indemnity leg, not a second condition loss).

## Evidence

Source-verified. Replay and year-rollover execution: **not re-probed**.
