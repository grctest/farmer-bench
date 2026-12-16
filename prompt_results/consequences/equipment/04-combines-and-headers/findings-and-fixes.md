# Findings and fixes - combines and headers

## Resolved since prior audit

None (no prior equipment audit).

## Open findings

### F-04-01 - Medium - Opening combine has no grain-tank seam

- File/symbol: `src/farmbench/engine/scenario.ts#buildStartingState` (machine
  construction) versus `src/farmbench/tools/registry/machinery.ts#buyMachine`
  (stamps `grainTankCapacityBu: equipment.grain_tank_bu, grainTankBu: 0`).
- Caller chain: `unload_grain` (`machinery-logistics.ts`, line ~664) refuses when
  `machine.grainTankCapacityBu === undefined`; `machineCapabilityVerdict`
  (`GRAIN_TANK_FULL`) and `applyHarvestCompletion` tank accrual are guarded on
  the same field.
- Before/after: opening `combine_class7` (350 bu catalog tank) has no tank, so
  `unload_grain` returns `VALIDATION_ERROR: machine has no grain tank`, the tank
  never fills and harvest can never starve on it. A purchased class 9 does have
  the tank.
- Ledger/NAV: no direct cash, but a documented consequence (tank-full pause,
  unload logistics) is unreachable on the opening fleet.
- Fix: stamp `grainTankCapacityBu`/`grainTankBu` in `buildStartingState` from
  `equipment.grain_tank_bu` for every starting machine that has one (same rule
  as buy/lease).
- Regressions:
  - Negative: opening combine harvests past 350 bu, assert `GRAIN_TANK_FULL`
    blocks rebinding.
  - Positive: `unload_grain` moves the onboard bushels to a bin and clears the
    gate; a partial unload splits the lot and preserves the remainder.

### F-04-02 - Low - Rock-ingestion repair ignores stone-load magnitude

- File/symbol: `src/farmbench/engine/harvest.ts#rockIngestionOutcome`
  (`rockPresent: (field.stoneLoad ?? 0) > 0` at
  `crop-completion-harvest.ts`, line ~1078).
- Before/after: stone load 1 and 3 both produce exactly 25,000 cents and 2 days,
  while the separate stone-strike damage scales with load
  (`8_500 * max(1, stoneLoad)` and 1-6 pct condition loss).
- Fix: scale the repair by load (or document the flat fee as intentional).
- Regressions: Negative: stone load 3 costs more than load 1. Positive: load 0
  or an engaged trap costs nothing.

### F-04-03 - Low - Header with no fleet record is not gated for condition

- File/symbol: `src/farmbench/engine/scheduler/machine-capability.ts` lines
  ~201-233 (harvest header resolution reads `state.machinery.machines`).
- Before/after: `configuredHeaderId` naming a catalog header with no
  `MachineState` row skips the grounded/out-of-service check for the header;
  the combine is still gated. Opening headers are fleet rows, so this matters
  only for caller-supplied ids.
- Fix: refuse an unbound header id at order creation (or resolve it through the
  catalog row and require a fleet record).
- Regressions: Negative: forged header id -> refusal. Positive: real header row
  -> normal gate.
