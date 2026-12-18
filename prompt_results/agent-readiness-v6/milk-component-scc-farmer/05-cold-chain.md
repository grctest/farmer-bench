# Stage 5 — Cold chain

**Verdict: Partially functional.**

Tank physics is live on every Night tick: passive ambient gain, failure rise,
serviced-cooler removal, graded dump share, warm/cooler notices, paid `cool_tank` and
`service_cooler`, and a posted full-dump loss. Two structural gaps remain: the sale
path hard-blocks any tank above 4 °C before its graded dump/spoilage haircuts can run,
and bulk-tank capacity is a soft gate with an off-by-one and no invariant bounding
occupancy. The collect/sale temperature authorities also disagree with multiple herds.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `manage_dairy action=bind_tank|cool_tank|service_cooler|get_dairy_status|clean_spill|repair_fire` (`animal-care.ts:1922-1927`); phase `M/A/E`, domain livestock. Generated schema admits `action`, `herdId`/`herd_id`, `machineId`/`machine_id`, `tankTempC` | source-verified |
| Reachable | Pass | `bind_tank` requires a delivered, serviceable `bulk_tank` (`bulkTankServiceable`); paid actions check cash and post enabling tools (`animal-care.ts:1965-2008,2010-2088`); collect requires a bound serviceable tank (`registry-livestock.ts:1480-1494`) | source-verified |
| Executed | Pass | `nextTankTempC` (`dairy-operations.ts:207-248`) → `dairyTankTick` (`661-679`) on Night `advanceHerdForTick` (`livestock-tick.ts:1544-1553`); `tankDumpNotice` (`693-712`) and full-dump loss (`livestock-tick.ts:627-650`); `productUnitsPerHead` applies `(1 − dumpShare)` (`livestock-tick-helpers.ts:534-563`) | source-verified |
| Effective | Partial | Safe ≤4 °C, full dump ≥9 °C, graded share in between; cooler failure +3 °C/tick toward 20 °C ambient, default removal 1.5 °C/tick, serviced cap 5 °C/tick, thermostat lapse ×0.6. `cool_tank` 900c moves the named herd to 3 °C; `service_cooler` 4,500c sizes capacity. But the sale's `tankDumpShare`/`milkSpoilageShare` haircuts only run after `milkAndBlock` has already refused >4 °C | source-verified |
| Observable / recoverable | Partial | `get_dairy_status` publishes tank temp, ambient, required capacity, `holdsTarget`, graded dump share, hold/screen/withdrawal; notices `WARM_TANK`/`COOLER_FAILURE`; enabling tools on refusals. Readouts label all herds with the head-weighted mean | source-verified |
| Settled / durable | Partial | Night full dump posts a balanced `losses`/`livestock_sales` entry from `dumpedMilkLossCents` (`calibrated` base) when `dumpShare >= 1` (`livestock-tick.ts:627-650`); partial-dump/sale spoilage never posts a haircut (gate returns before it) | source-verified |
| Repeatable / economical | Not re-probed | no cooler failure/recovery cycle executed; capacity gate reads current source only | not re-probed |

## Full trace

1. **Physics**: `nextTankTempC(current, {coolerFailure, ambientC,
   coolerCapacityCPerTick})` = clamp(target 3, ambient) of
   `current + passive + failure − removal`; passive =
   `min(4, (ambient − current)×0.12)`; failure = 3 when active; removal = configured
   capacity or 1.5.
2. **Cooler seam**: `coolerForHerdWithTank` applies bound-tank condition and thermostat
   calibration lapse (`dairy-operations.ts:584-632`).
3. **Night caller**: `advanceHerdForTick` builds `dairyTankTick` with weather tMax and
   `cooler.working ? capacity : 0`, writes `herd.tankTempC`, and reduces accrual by
   `(1 − dumpShare)` (`livestock-tick.ts:1544-1553,1589-1612`).
4. **Notice/loss**: `tankDumpNotice` raises `WARM_TANK` (no failure) or
   `COOLER_FAILURE`; at `dumpShare >= 1` Night posts `dumpedMilkLossCents` and zeroes
   `productUnits` (`livestock-tick.ts:608-650,1811`).
5. **Recovery**: `manage_dairy cool_tank` pays 900c and sets the named herd to 3 °C;
   `service_cooler` pays 4,500c and installs `servicedCoolerCapacityCPerTick(ambient)`
   capped at 5 °C/tick (`animal-care.ts:2010-2088`).
6. **Capacity gate**: collect computes `usedL = bulkTankOccupancyLitres({lots:
   state.inventory, herds: state.livestock})` and refuses only when
   `usedL > tank.milkCapacityL`, with `enablingTool: sell_product`
   (`registry-livestock.ts:1559-1583`).
7. **Sale gate**: `milkTank = bulkTankObservation(welfareHerds)` head-weighted;
   `milkOutletBlock` computes `dumpShare` but hard refusal comes from
   `milkAndBlock` at >4 °C (`registry-livestock-sales.ts:938-1044`). The post-gate
   `tankDumpShare`/`milkSpoilageShare` lines (`1257-1288`) therefore only execute at
   ≤4 °C where both shares are 0.
8. **Ledger/NAV/Invariants**: Night dump balances; `herd.tankTempC` is finite in
   [-50,100], `herd.bulkTankUsedL` finite non-negative; no invariant bounds occupancy
   to capacity (`invariants-livestock.ts:103-108`).

## Findings and leads

- **High (MF-02)**: the graded cold-chain haircuts are dead on the sale path.
  `milkAndBlock` (`dairy-operations.ts:808-816`) refuses `TEMPERATURE` at any tank
  >4 °C, and the sale returns on that block (`registry-livestock-sales.ts:1022-1043`)
  before `tankDumpShare`/`milkSpoilageShare` are applied (`1257-1288`).
  `milkSpoilageShare` is positive only above 4 °C (`dairy-operations.ts:722`), so it
  can never reduce a sale the handler admits. Fix: for 4–9 °C settle a partial dump
  (replace the hard refusal with `(1 − dumpShare)`) and compute spoilage from the
  sold lots' collection stamps; keep ≥9 °C and withdrawal as hard refusals.
- **Medium (MF-06)**: collect gates the named herd's own `tankTempC`
  (`registry-livestock.ts:1671,1686`), while sale gates the head-weighted average of
  all dairy herds (`registry-livestock-sales.ts:938`). With two herds, cooling one
  can leave the average >4 °C so `cool_tank` cannot unblock the sale. Fix: gate sale
  per source herd or make `cool_tank`/`service_cooler` accept a herd list; publish
  each herd's own temperature (also fixes stage-1 labels).
- **Medium (MF-07)**: bulk-tank capacity is soft and off-by-one. The refusal is
  `usedL > tank.milkCapacityL` (`registry-livestock.ts:1567`) checked *before* adding
  the new `requiredL`, so equality passes and an overfill is accepted; `milkUsedL`
  (`machinery.ts:94`) and `bulkTankUsedL` (`herd-state.ts:286`) have no upper-bound
  invariant (`invariants-livestock.ts:103-104` checks only non-negative). Fix: refuse
  `usedL + requiredL > capacity`, write `milkUsedL`, and add an invariant
  `milkUsedL <= milkCapacityL` (and `bulkTankUsedL <= BULK_TANK_CAPACITY_L`).
- **Low (MF-13)**: `holdsTarget` compares cooler capacity to
  `requiredCoolerCapacityCPerTick(ambientC, tankTempC)` evaluated at the *current*
  warm temperature, so a warm serviced tank reports `holdsTarget: true`
  (`animal-care.ts:1961-1964,2312`).

## Not verified

No Night cooling failure, dump or recovery cycle was executed (`not re-probed`). The
dead-haircut and off-by-one conclusions are source-derived.
