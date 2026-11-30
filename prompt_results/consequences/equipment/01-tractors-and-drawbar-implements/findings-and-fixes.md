# Findings and fixes — tractors and drawbar implements

## Critical

None. No state corruption, money mint, harness crash or core-loop blocker was found in
the traced tractor/tillage paths. Rejections precede mutation; completions, shop jobs
and settlements post once; repair nets cost against gain.

## High

### F-T1 — No machine-fire consequence path

- Finding: no event/fire caller in the traced anchors writes machine, fuel, structure
  or worker state for a tractor/implement fire. A fire changes nothing persisted.
- Exact file/symbol: absent caller for fire in `src/farmbench/engine/machinery.ts`
  (`applyMachineWear`, `rollBreakdown` cover wear/breakdown only) and
  `src/farmbench/engine/machinery-system.ts#createMachinerySystem`.
- Fix: add a fire incident path (condition loss + `outOfService` + worker/liability
  effect + paid recovery), or document the design decision that fire is out of scope.
- Positive regression: trigger a machine fire, verify condition/`outOfService`,
  liability and alert post once with `repair_machine` enabling.
- Negative regression: normal hot-day work, verify no fire state, no alert, no posting.

### F-T2 — Fuel-grade/contamination identity is not a persisted gate

- Finding: fuel is litres + `winterDiesel` flag + 5 L reserve (`fuelBurnAgainstReserve`,
  `FUEL_TANK_RESERVE_L`); there is no persisted wrong-grade/contaminated-fuel or dirty
  hydraulic-residue identity, so contamination cannot reach lots, workers, water,
  neighbors or buyer refusal, and caller relabels cannot be tested against a gate.
- Exact file/symbol: `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`,
  `#machineFuelBurnL` (no grade/contamination field on the consumed state).
- Fix: add a persisted fuel grade/contamination field consumed by burn, wear,
  soil/crop effects and every outlet gate (sale, collateral, custom hire, feed
  diversion, insurance).
- Positive regression: introduce wrong/contaminated fuel, verify persisted identity,
  downstream effects and outlet refusal/discount.
- Negative regression: correct winter diesel, verify no flag, no alert, full price.

### F-T3 — No spill creation, containment, cleanup-cost or spread path

- Finding: fuel/hydraulic/soil spills have no creation event, no containment action,
  no cleanup cost and no water/soil spread caller; fuel burn alone is (correctly) not
  treated as a spill, leaving the whole class absent.
- Exact file/symbol: absent spill seam across `src/farmbench/engine/machinery.ts`,
  `machinery-system.ts` and shop/registry tools.
- Fix: add spill creation + containment + paid cleanup with persisted soil/water
  effects and reporting, or document spill as out of scope.
- Positive regression: cause a spill, verify persisted contamination, cleanup cost
  posts once, spread reaches the documented seams.
- Negative regression: normal fueling, verify no spill state, no cost, no alert.

## Medium

### F-T4 — Cleaning has no live state/cost path

- Finding: residue on points/shanks/rollers/couplers and cooling-surface fouling have
  no persisted dirt state and no cleaning cost/action caller, so skipping cleaning is
  free and its wear/fuel consequence cannot be priced.
- Exact file/symbol: absent cleaning seam in `src/farmbench/engine/machinery.ts` and
  `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`
  (calibration exists; cleaning does not).
- Fix: add a persisted fouling state with a paid cleaning action consumed by
  wear/fuel/seedbed settlement, or document cleaning as out of scope.
- Positive regression: work dirty then clean, verify fouling clears for a charged cost
  with wear/fuel effect bounded.
- Negative regression: clean-then-work, verify no fouling flag and no extra cost.

## Low

### F-T5 — T3 qualification and 300 hp-unit economics rest on thin coupling

- Finding: `operatorQualifiedForOperation` and the 21-day lead for `row_crop_tractor_300`
  are traced, but high-draft misuse pricing (ballast/weight/fuel effects via
  `machineWeightFuelUpliftPct` + `factoryOptionsAdjustments`) is easy to misread as a
  free upgrade unless the `configure` stamps are inspected.
- Exact file/symbol: `src/farmbench/engine/machinery.ts#checkMachineConfigure`,
  `#machineWeightFuelUpliftPct`, `#factoryOptionsAdjustments`.
- Fix: surface the weight/option uplift in the pre-work quote/observation so the agent
  sees the cost before committing draft work.
- Positive regression: mis-ballasted heavy draft shows the uplift and fuel cost
  pre-commitment.
- Negative regression: correctly configured draft shows no uplift and no warning.

## Verified as current (not findings)

- Service clocks (100 h / 500 km), overdue, neglect uplift, grounding at 40 with
  rate-0 gating, work-rate degradation band.
- `tyres` 8% and `cultivator_depth` 3% fuel debits via bounded `calibrationFuelUpliftPct`
  (never-calibrated = overdue from day one; ordinals survive rollover).
- 5 L reserve with stall semantics; 70/250/500 L catalog tanks; 7/14/26 L/h burn.
- `coldStartFailureRisk(winterDiesel, freezing)` + `machineColdExposureLossPct`;
  `winterDiesel` and `laidUp` persisted on `MachineState`.
- `IMPLEMENT_INCOMPATIBLE` refusal before mutation for underpowered/incapable binding.
- Breakdown pauses both units with `outOfService`/`readyTick` rebinding gates.
- Tillage writes `compaction`, `deepCompaction`, `rootingDepthCm`, `residueKgHa`,
  `weedSeedbank`, `seedbedQuality`, `lastTillageYearIndex/Day` (`TILL_SETTINGS_DEFAULTS`
  30 cm / 30 cm / 1 pass) via `compactionUplift` + `tillagePolicyFor/Settlement`.
- Repair quotes, parts delays, downtime, bounded gain, NAV-netting; sale/auction from
  live condition; single-posting settlement and replay safety.
