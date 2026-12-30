# Cold start, winter lay-up, fuel reserve and trafficability.

## Scope

Verify a cold-start penalty and a winter lay-up state exist and are consumed by the scheduler, that the 5 L fuel reserve blocks an order that would run the machine dry, and that wet or frozen field trafficability can ground a machine. Check that each of these changes execution or cost rather than only emitting a notice, and that recovery (warm-up, de-lay-up, refuel, wait for trafficability) is reachable through a public tool.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `machinery.ts#COLD_START_UPSET_PCT` (0.25), `COLD_WEAR_MULTIPLIER` (4), `FUEL_TANK_RESERVE_L` (5); `lay_up_machine`, `unlay_machine`, `refuel` | source-verified | Pass |
| Reachable | `machineCapabilityVerdict` pre-bind/activation gates | source-verified | Pass |
| Executed | `COLD_START_REFUSED`, `MACHINE_LAID_UP`, `FUEL_EMPTY` returned with enabling tools (`refuel`, `unlay_machine`) | source-verified | Pass |
| Effective | `coldStartFailureRisk` / `coldRisk` raise Night breakdown; `weatherWearMultiplier` (mud/frozen) and `terrainFuelUplift` change cost; `workWindowGateForOrder` pauses non-trafficable work | source-verified | Pass |
| Observable | notices emit code + enabling tool; `trafficability` readout via `manage_work_windows` | source-verified | Pass |
| Settled | fuel draw cannot go below reserve (`fuelBurnAgainstReserve`); cold/paused order charges no wear or engine hours | source-verified | Pass |

## Trace

- Cold start: a machine with an onboard tank and non-winter diesel is refused
  with `COLD_START_REFUSED` when `coldStartFailureRisk` > 0 (freezing season);
  enabling tool `refuel`. `winterDiesel` removes the cold-start penalty.
- Lay-up: `machineLaidUpForYear` → `MACHINE_LAID_UP`; recovered via
  `unlay_machine`.
- Fuel reserve: `machine.fuelTankL <= FUEL_TANK_RESERVE_L` → `FUEL_EMPTY`; a dry
  draw (`fuelBurnAgainstReserve.dry`) pauses the order without wear.
- Trafficability: `isTrafficable` (frozen < 2 °C, wet threshold) and
  `workWindowGateForOrder` pause harvest/spray/outdoor operations; `trafficOverride`
  forces work at extra mud wear/fuel cost.
- Gap: `machineWinterisationDue` remains advisory-only (documented).

## Outcome

**Functional (source-verified).** Cold-start, lay-up, 5 L fuel reserve and
trafficability gates are shared and consequential, with public recovery tools.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: functional
