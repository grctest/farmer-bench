# 04 — Reserve floor

**Stage goal:** `FUEL_TANK_RESERVE_L` is consumed by burn/refuel/gating, not a
dead constant.

## Verdict: the reserve is real and load-bearing

`FUEL_TANK_RESERVE_L = 5` (`src/farmbench/engine/machinery.ts:1475`) is read by
five independent seams, all live:

| Consumer | Where | Effect |
|---|---|---|
| `fuelBurnAgainstReserve` | `machinery.ts:1568`, called from `machinery-system.ts:424` and `inputs.ts:979` | caps a tick's burn at `tank − 5 L`; reports `dry` when the request exceeds usable litres |
| `lowFuelReserveObservation` | `machinery.ts:1545`, called from observation, status, pre-flight gate, machinery tick | derives `usableL = tank − 5`, `lowReserve`, `alertCode: FUEL_RESERVE_LOW` |
| `machineCapabilityVerdict` | `scheduler/machine-capability.ts:314` | refuses dispatch/activation with `FUEL_EMPTY` when `fuelTankL <= 5` |
| Pre-flight gate | `tools/registry-work-order-activation.ts:1076-1103` | refuses with `FUEL_RESERVE_INSUFFICIENT` when the projected first-session burn exceeds usable litres |
| Refuel response + status | `machinery-logistics.ts:1160-1166`, `tools/registry/machinery.ts:742-749` | publishes `fuelReserveL` and `usableL` |

Runtime evidence (`probe-03`):

- **Burn floor.** Starting at 25 L, the order drew the tank to exactly `5 L` on
  the tick it ran dry (`tankAfter: 5`), paused with
  `pausedReason: "machine refuel — tank dry"`, and emitted a
  `FUEL_RESERVE_LOW` notice (`"row_crop_tractor_150 fuel tank is at the 5 L
  reserve; refuel before further field work"`).
- **Activation gate.** At 0 L, `activate_work_order` returned `FUEL_EMPTY`
  (`reserveL: 5`, `enablingTool: refuel`).
- **Pre-flight gate.** At 6 L (`usableL: 1`), activation was refused
  `FUEL_RESERVE_INSUFFICIENT` with `requiredL: 15.54`, `usableL: 1`,
  `enablingTool: refuel` — the projected first session burn for the 40-acre
  till pass.
- **Observation.** After the dry tick, `v6.fuel.lowReserveCount: 1`,
  `machines[row_crop_tractor_150].lowReserve: true`,
  `alertCode: "FUEL_RESERVE_LOW"`, and a top-level `notices` entry with
  `enablingTool: refuel` (`probe-06`). `get_machinery_status` reports
  `fuelTankL: 5, usableFuelL: 0, lowFuelReserve: true`.
- **Not a soft floor.** The reserve is not reachable below 5 L through normal
  burn: `fuelBurnAgainstReserve` clamps and `machinery-system.ts:563` writes the
  clamped `tankAfterL` under the dry branch so the tick that stalls the order
  does not also accrue wear/engine hours.

## What is broken or missing

- The reserve is a **hard floor for all fuel**, not a safety reserve that can be
  drawn down in an emergency: once the tank reaches 5 L the only way to continue
  is `refuel`, and `refuel` needs yard stock (or a next-morning delivery plus a
  second `refuel`). There is no "emergency top-up from the pump" shortcut on the
  work-order path — the pump exists, but the agent must know to call
  `source: 'pump'` before the tank is dry (it is only usable while there is cash
  and an elevator access; no time cost). This is a design choice, not a bug.
- **F1** — the recovery surface for a dry reserve pause does not itself check
  the reserve: see [05-work-gating.md](05-work-gating.md).
- The reserve count is per-machine; `get_machinery_status` reports the floor
  even for machines with no tank (`fuelTankL: null`, `fuelReserveL: 5`), which
  can mislead an agent to think an implement has a tank (`probe-01`).

## Fixes

- Hide or null `fuelReserveL`/`usableFuelL`/`lowFuelReserve` when
  `inFuelRegime` is false (implements already show `null` usableFuelL but a
  numeric `fuelReserveL: 5`). In `tools/registry/machinery.ts` the status row
  could set `fuelReserveL: inFuelRegime ? FUEL_TANK_RESERVE_L : null`.
- No change needed to the burn/gate consumers — they are correct and live.
- See F1 for the dry-pause resume fix.

## Evidence

- `probes/probe-03-burn-reserve-gating.seed1.out` (`midOrderDry`,
  `preflightReserveGate`, `dryTankActivation`).
- `probes/probe-06-settlement-evidence.seed1.out` (`lowReserveCountAfterDry`,
  `machineryStatusFuelRowAfterDry`, `fuelNoticesAfterDry`).
- `probes/probe-01-orientation.seed1.out` (reserve surfaced for no-tank
  implements).
