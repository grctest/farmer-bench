# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed year show fuel state changing decisions and cash, or is it cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Smoke phase advances | 4, clock day 2 morning | `bun run farmbench smoke --seed 1` |
| No-op year | 1460 ticks, NAV 20,052,656¢, hash `5be0f980…a979fa` | `bun run farmbench run --seed 1` (exit 0) |
| Scripted year | exit 1, `Canonical JSON does not allow values of type undefined` | `bun run farmbench run --seed 1 --driver scripted_farm_year` (twice) |
| Dispatcher year | 364 `advance_one_day` calls → day 365, ticks 1456 | `fuel-probe2.out.json` `year.finalClock` |
| Fuel work postings | `fuel` debit 49,797¢ total | `year.ledger.fuelDebitCents` |
| Refuel postings | `fuel_expense` debit 67,200¢ (8 × 70 L × 120¢) | `year.ledger.fuelExpenseDebitCents` |
| Prepaid delivery postings | 0¢ (no bulk yard order in the year probe) | `year.ledger.prepaidDebitCents` |
| Diesel stock draw | 1000 L → 440 L | `year.finalDieselLots` |
| Tank at year end | 70 L, later refuels rejected `TANK_FULL` | `year.workSamples`, `year.finalTank` |
| Machine availability | `MACHINE_OUT_OF_SERVICE` from day 210 onward | `year.workSamples[7..12]` |
| Final cash | 9,194,527¢ | `year.cashCents` |

## What works

- The clock and season are real: 365 days × 4 phases is observable through both the CLI (1460 steps) and the dispatcher year (ticks 1456 at day 365 morning after starting at tick 0).
- Refuels mutate real inventory and post balanced ledger entries: 8 fills drew 560 L from the opening diesel lot and posted 67,200¢ to `fuel_expense`.
- Work progress posts balanced `fuel`/`repairs`/`cash` postings in the same year (49,797¢ to `fuel`).
- The dry-fuel state transition is observable and consequential when it occurs: a 4 L tank produced a stalled order at 86.4%, a real pause reason, and required a refuel + `activate_work_order` to finish (probe3).

## What is broken or missing for an AI agent

- **The year's fuel state does not drive the cost it is charged.** `fuel` 49,797¢ is a flat hourly number, not a function of the 560 L drawn or the 67,200¢ spent on refills (stage 6). Cash changes for fuel, but the two numbers cannot be reconciled through the public tools.
- **In the year probe, fuel never became the binding constraint.** The tractor stopped working because of `MACHINE_OUT_OF_SERVICE` (wear/breakdown from day 210), not because of an empty tank; later refuels returned `TANK_FULL`. The lens's claim that fuel gates field work is unproven over the full season for a machine that is never allowed to run dry.
- **Default-year evidence is inert.** The no-op `farmbench run --seed 1` advances 1460 ticks without exercising any fuel mechanic (README states the smoke/no-op drivers do not run farm mechanics), so the published year evidence says nothing about this lens.
- **The only fixed-seed scripted driver cannot be used as cross-check evidence** in this tree: it exits 1 with `Canonical JSON does not allow values of type undefined`. That is an adjacent blocker to reproducing the reference year cited in `lat.md/validity-evidence.md#Baselines`.
- **No settlement summary ties the loop together.** There is no tool or report that tells the agent total litres burned, litres delivered, average paid price, fuel posted to the ledger, or the resulting cash/NAV effect for the season; the agent must read raw inventory and postings.

## Fix

1. After fixing the shared burn/price path (stage 6) and default tank seeding (stage 1), add a season-end `get_fuel_summary` read tool (litres bought, delivered, burned, reserve events, `fuel` + `fuel_expense` totals, cash effect) so fuel state visibly changes decisions and cash.
2. Repair the seed-1 scripted driver's canonical-JSON failure (`src/farmbench/runner/scripted.ts` settlement/undefined field) and regenerate `docs/reference/scripted-year-baseline.json` so the fuel path can be cross-checked against the published year.
3. Add a regression test that a seed-1 dispatcher year with a bound work order has `ledger fuel debit === burnedL × paidPricePerL` (within rounding) and that a dry tank holds the order until refuel.

## Evidence citations

`lat.md/validity-evidence.md#Baselines:7-11`; `lat.md/runner-scripts.md#Scripted farm driver:7-11`; `lat.md/simulation.md#Phase clock:7-11`; `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`; `src/farmbench/engine/machinery-system.ts:81,160-171,189-201`; `src/farmbench/engine/scheduler/index.ts:938-945,1158`; probes `seed1-run.out`, `seed1-scripted.out`, `seed1-scripted2.out`, `fuel-probe2.out.json` field `year`.
