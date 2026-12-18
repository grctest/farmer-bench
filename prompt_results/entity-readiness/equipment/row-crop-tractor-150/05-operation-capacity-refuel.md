# Stage 5: Operation, capacity, buffers and refuelling

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `refuel` single entry with typed args; `get_machinery_status` reserve readout |
| Reachable | PASS | yard/pump sources; yard stock/delivery gates; cash guard |
| Executed | PASS | tank draw, ledger post, scheduled next-morning delivery |
| Effective | PASS | `fuelTankL`, `winterDiesel`, inventory litres and cash mutate; prices state-derived |
| Observable and recoverable | PASS | `FUEL_RESERVE_LOW`, `TANK_FULL`, `POWER_UNIT_REQUIRED`, enabling `refuel` |
| Settled and durable | PASS | balanced ledger entry; delivery scheduled; once on arrival |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Trace

`refuelToolEntry` (`src/farmbench/tools/registry/machinery-logistics.ts:796`) requires a positive integer `litres`, accepts `source` 'yard'/'pump', and derives price from `dieselQuoteCentsPerL` (`src/farmbench/engine/machinery.ts:1424`: catalog diesel base 120¢/L from `data/products/fuel.json`, supply-shock multiplier and macro coupling). Pump source charges `dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L (20)` (`:918-989`); yard source draws FIFO diesel lots, blocks ungraded lots (`:1029-1044`), stamps winter grade only when every drawn lot is winter (`:1047-1052`), and schedules the shortfall as next-morning delivery with `fuelDeliveryCostCents` (`src/farmbench/engine/fuel-pricing.ts:42`: 15¢/L fee, 2% at 500 L, 5% at 1,000 L; no stacking). `YARD_TANK_CAPACITY_L = 2000` and `FUEL_TANK_RESERVE_L = 5` (`machinery.ts:1394,1400`).

Burn: `machineFuelBurnL` (`:1552`) = hours × rate × uplifts; 14 L/h from the catalog via `fuelRateLPerHour` (`machinery-system.ts:766`). `fuelBurnAgainstReserve` (machinery.ts:1493) never drains below 5 L; a dry tank adds the machine to `dry`, and the work order is paused with reason 'machine refuel — tank dry' (`machinery-system.ts:511-517,588-600`) with a `FUEL_RESERVE_LOW` alert pointing at `refuel`. Caller grade is a request label echoed in `ignoredArgs`; cash/price never caller-controlled. Capacity derives machine slots from the serviceable fleet (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:343`). Evidence class: source-verified; catalog base committed-artifact.

## Entity-specific checks

- 250 L tank / 14 L/h ≈ 17.5 field hours before the 5 L reserve; usable litres published in status.
- Pump premium +20¢/L is applied only on pump refuels; yard bulk tiers apply only to delivered quantity, not per-operation burn.
- Mid-job outage pauses the order non-destructively with an enabling `refuel` path; no hours/condition accrue on the dry tick.

## Findings

- No stage-specific open finding.

Back to the [pack index](README.md).
