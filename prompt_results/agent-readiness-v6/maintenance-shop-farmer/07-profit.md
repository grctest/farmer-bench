# Stage 7 - Profit, repeatability and ruleset split

Persona reconciles the maintenance programme across preventive, reactive and no-maintenance controls. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. **No 365-day run was executed**: this batch is source-only, so the economic result is *not established by a run*. What follows is a source-derived reconciliation of the cash/NAV channels plus the arithmetic each control would face. Every figure is **source-verified arithmetic**, not a runtime result.

## Cash and NAV channels

| Channel | Where it posts | Sign |
| --- | --- | --- |
| Parts purchase | `repairs` debit / `cash` credit (`shop.ts#pay:134-153`) | cash out; expensed (no inventory asset) |
| Shop repair quote | `repairs`/`cash` at open (`shop.ts:370`) | cash out |
| Dealer repair | `repairs` debit total, `cash` credit labour, `inventory` credit parts (`machinery-repair.ts:413-446`) | cash out; yard also consumes a spare-parts lot |
| Preventive service | `repairs`/`cash` at Night (`machinery-system.ts:2783-2800`) | cash out |
| Refuel | yard/pump fuel purchase (`machinery-logistics.ts#refuelToolEntry:828-...`) | cash out, fuel inventory in |
| Work-order fuel | `postWorkOrderCosts` (`scheduler/index.ts`) at catalog/macro diesel price | cash out |
| Labour | payroll (`labor-payroll.ts#laborPayrollToolEntries`) | cash out |
| Downtime | `outOfService` machines leave `capacityResourcesForState`'s serviceable fleet (`scheduler/capacity.ts:391-417`) | lost capacity, no posting |
| NAV | `resaleValueCents` written by `withRecomputedResale`, summed at `scoring.ts:814-817` | NV moves with condition |

## Control comparison (source arithmetic, illustrative V = 500,000c, g = 20, c = 40)

| Control | Cash cost | NAV change | Note |
| --- | --- | --- | --- |
| No maintenance | 0 | continuous condition loss; breakdown at the seeded hazard; grounded below 40 stops work | downtime halves capacity |
| Reactive dealer repair | `V*c/100*g/100 = 40,000c` | `+0.75 V g/100 = +75,000c` | net **+35,000c NAV** at c=40; repeats while c<75 (MSH-16) |
| Preventive `schedule_maintenance` | `0.02*resale(c) + 12,000 ~= 15,000c` for 60 points | `+0.75*0.6V = +225,000c` | net **+210,000c NAV** (MSH-15); automatic at 100 h |
| Shop job | `V*g/100 = 100,000c` | `+75,000c` | net **-25,000c** and 5x the dealer price at c=40 (MSH-19) |
| Bay upgrade | 0 | 0 | removes the throughput cap for free (MSH-01) |

The ordering is structural: the preventive service is the cheapest per condition point, the shop job is the most expensive, and the dealer repair is subsidised. None of these figures depend on a seed; only how fast condition is reached does.

## Repeatability

- **Second cycle.** Wear re-lowers condition (`applyMachineWear`, 100-hour service cadence resets `lastServiceEngineHours`), so service and repair can be repeated every cycle; the @lat service reset is persistent (`machinery-system.ts:2776-2782`).
- **Guard paths.** `SERVICE_NOT_DUE`, `MAINTENANCE_ALREADY_SCHEDULED`, `INSUFFICIENT_FUNDS`/`INSUFFICIENT_CASH`, `REPAIR_ALREADY_PENDING`, `NOT_READY`, `ALREADY_CONTAINED`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_INVENTORY` all fail non-destructively (no partial posting).
- **Hard stop.** `MAX_REPAIR_JOBS`/`MAX_PARTS_LINES` are lifetime caps with no clearing action (MSH-14), so "repeatable for a season" does not hold for shop jobs.
- **Terminal state.** A machine at condition 0 is still a fleet member with `condition > 0` the capacity gate; it is excluded from serviceable machines, and repair can restore it - no permanent dead end.

## Ruleset split: `standard` vs `realism_v1`

- The shop, service, repair, wear, breakdown, grounding and NAV paths read no ruleset flag (`src/farmbench/engine/machinery-system.ts`, `shop.ts`, `machinery.ts` contain no ruleset branch for them): the findings above apply to both.
- `realism_v1`-only weighting: deferred-upkeep debt. `get_upkeep` returns only the reserve proxy in `standard` (`lat.md/machinery-labor.md:75`), so deferred-upkeep debt is cosmetic there, while `machineryNeglectUpliftWithLedger` raises breakdown probability from `state.upkeep.items` debt points (`machinery-system.ts:446-449,2379-2383`; `machinery.ts:2212-2232`).
- Odometer: `applyMachineOdometer` runs every phase in every ruleset (`machinery-system.ts:679,2395-2420`) via `accumulateMachineOdometerKm`; `recordMachineDistanceKm` (`machinery.ts:2272-2280`) is documented as the realism-only writer but currently has no caller (Low, verification.md).
- Cold exposure and lay-up run in the Night pass without a ruleset gate (`machinery-system.ts:684-691`), so `COLD_WEAR_MULTIPLIER` and `COLD_START_UPSET_PCT` apply to both, with lay-up protection available in both.

## Verdict

- **Technical support: Partially functional.** The loop is live and observable, but MSH-13 (schema), MSH-14 (lifetime cap) and MSH-17 (job overlap) prevent a clean season-long shop discipline.
- **Economic result: Not established by a run.** Source arithmetic shows the maintenance economics are currently dominated by NAV mints (MSH-15, MSH-16) rather than an honest uptime-per-dollar trade-off; a fixed-seed 365-day run is required to measure it.
