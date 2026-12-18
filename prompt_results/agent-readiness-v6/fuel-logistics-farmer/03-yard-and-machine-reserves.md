# Stage 3 — Yard and machine reserves

**Stage verdict: Partially functional.** Machine tanks have a hard 5 L unreachable floor, `TANK_FULL` rejects a full tank, and yard capacity (2,000 L) accounts for on-hand plus incoming orders. There is **no enforceable yard reserve floor** — the yard can be drawn to zero — and no public read tool discloses pending fuel litres.

## Trace

| Gate | Current implementation | Exact symbol | Class |
|---|---|---|---|
| Machine capacity | `defaultFuelCapacityL` by kind; catalog `fuel_capacity_l` wins when present; a stamped `null` capacity is refused as `POWER_UNIT_REQUIRED` so an implement cannot enter the fuel regime silently | `src/farmbench/engine/machinery.ts#defaultFuelCapacityL`; `src/farmbench/tools/registry/machinery-logistics.ts#catalogFuelCapacity`, ~879–899 | source-verified |
| Machine reserve | `FUEL_TANK_RESERVE_L = 5`; `lowFuelReserveObservation` reports `usableL = max(0, tank-5)`; `fuelBurnAgainstReserve` never draws below 5 L and flags `dry` | `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, `#lowFuelReserveObservation`, `#fuelBurnAgainstReserve` | source-verified |
| Machine fill guard | `space = capacity - tankBefore`; `space <= 0` → `TANK_FULL`; fill capped at space; `refuelTank` clamps to capacity | `src/farmbench/tools/registry/machinery-logistics.ts` (~900–917); `src/farmbench/engine/machinery.ts#refuelTank` | source-verified |
| Yard capacity | `YARD_TANK_CAPACITY_L = 2000`; `orderYardFuel` rejects when `onHand + incoming + litres > 2000`; machine-fill shortfall path rejects when `yardAfter + pendingIncoming + shortfall > 2000` with `TANK_CAPACITY` | `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`; `machinery-logistics.ts` (~993–1012, ~1343–1362) | source-verified |
| Pending incoming | `pendingFuelLitres` sums `scheduled` rows of kind `fuel_delivery` | `src/farmbench/tools/registry/machinery-logistics.ts#pendingFuelLitres` | source-verified |
| Dispatch gate | `machineCapabilityVerdict` refuses a tank at/below reserve with `FUEL_EMPTY` and `enablingTool: 'refuel'`; winter grade refusal with `COLD_START_REFUSED` | `src/farmbench/engine/scheduler/machine-capability.ts` (~270–305) | source-verified |
| Observation | `get_machinery_status` publishes tank, capacity, reserve, usable, low flag; `get_observation` publishes yard litres/capacity and low-reserve count | `src/farmbench/tools/registry/machinery.ts` (~727–743); `src/farmbench/engine/observe.ts` (~266–302) | source-verified |
| Persistence / invariants | Values are plain state fields; `assertStateInvariants` checks non-negative inventory quantities/values but has no fuel-capacity or reserve invariant | `src/farmbench/engine/state/invariants.ts#assertNonNegative`, `#assertUnique` | source-verified |
| Settlement | Yard draw credits `inventory` by consumed book value; delivery debits `prepaid_expenses`; NAV inventory reads lot values (`collectRawSums`) not the ledger inventory account | `src/farmbench/tools/registry/machinery-logistics.ts` (~1080–1098); `src/farmbench/engine/scoring.ts#collectRawSums` (~771–775) | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Only the machine tank has an enforced reserve; no `YARD_*_RESERVE` constant or floor exists in source | source-verified | grep of `src/farmbench` for reserve constants; only `FUEL_TANK_RESERVE_L` and power `GENERATOR_LOW_RESERVE_NIGHTS` |
| `refuel` yard draw can reduce `yardStock` to 0 with no refusal | source-verified | `machinery-logistics.ts#refuelToolEntry` (~993–997) |
| Pending fuel litres are used internally for capacity checks but never returned in tool data | source-verified | `machinery-logistics.ts#pendingFuelLitres`, `#orderYardFuel` (~1344) |
| A full machine tank is rejected before any purchase/ledger write | source-verified | `machinery-logistics.ts` (~903–916) |
| Machines with catalog fuel capacity `null` cannot silently enter the regime | source-verified | `machinery-logistics.ts` (~879–899) — but note `fuelTankL === undefined` machines bypass the burn/dry pass in `machinery-system.ts` (~413–416) |

## Open findings touching this stage

- **FL-06 (Medium)** — no yard reserve floor; persona "never breaches reserve" has no yard-side enforcement.
- **FL-04 (Medium)** — a tank at reserve stalls the order, but the ledger still charges the full requested burn.
- **FL-05 (Medium)** — grade/contamination stamp helper has no caller; yard draw does not run the fuel exit gate.

## Verdict

Machine reserve: **fully functional**. Yard capacity accounting: **fully functional**. Yard reserve floor and pending-detail observability: **partial/absent**. No economic claim.
