# Stage: drainage, power, frost and winterisation

Whether tile drainage, utilities/power, frost gates and winterisation behave as constraints.
Runtime not re-probed; source-verified.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `install_tile`, `setDrainageOutlet`, infrastructure tools |
| Reachable | Yes | field-work/infrastructure registries; scheduler reads |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | drainage blocks/design bounded; power gates |
| Observable | Yes | status tools and field observation |
| Settled/durable | Yes | drainage seam and power state persisted |
| Repeatable | Yes | deterministic from state |

## Trace

- **Tool/schema:** `install_tile` (`tools/registry/field-work.ts:1357`);
  `setDrainageOutlet` (`engine/water-operations.ts:637`), dispatched through
  `manage_water_ops` (`tools/registry/water-operations.ts:258`).
- **Registration/availability:** `infrastructureBlocksField`
  (`engine/infrastructure-assets.ts:1216`) is read by the scheduler at
  `engine/scheduler/index.ts:894,1157,1627,1707`.
- **Handler:** `engine/tile-drainage.ts` owns design and trafficability;
  `engine/power-system.ts` owns power availability.
- **Engine mutation:** a drainage/utility failure can block field work; the
  refusal names `install_tile` or `manage_work_windows`
  (`engine/work-windows.ts:249-293`). Drainage outlet changes require a tile
  install (`water-operations.ts:652,692`).
- **Scheduler/Night caller:** the scheduler checks infrastructure before
  dispatching field work; water ops advance at Night.
- **Persisted state/invariants:** drainage design is bounded and
  trafficability gain is 0..0.25 (`lat.md/invariants.md:21`,
  `assertDrainageState`); power availability parity is asserted only when the
  power bucket is enabled (`assertPowerAvailabilityParity`).
- **Observation/alert:** winterisation and frost status are published
  (`engine/observe-views.ts:1914`, `engine/observe-alerts.ts:1162`).
- **Ledger/NAV:** tile install and power costs post cash; failed wells/pumps can
  block irrigation.
- **Evidence class:** source-verified.

## Notes

- `winterisationStatus` (`water-rights.ts:959`) and `burstPipeOutcome`
  (`:991`) have live callers in `agronomy-field-weather.ts:263,273`,
  `agronomy-charges.ts:31` and the observation views, so the winterisation
  charge is not dead code.
- `frostProtectionOutcome` (`water-rights.ts:1335`) is called by
  `water-operations.ts:446`.
- `frostPlantingGate` (`water-rights.ts:1230`) is called by
  `tools/registry-work-order-planting.ts:137`.
