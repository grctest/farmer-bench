# Consequence audit — irrigation and water equipment

Source-only audit of omitted, delayed, misconfigured, frozen, broken or contaminating
irrigation and farm water supply, traced from the pivot through field water and
livestock gates — compounding drought, paid recovery, refusal, ledger and NAV.
Runtime was not re-probed.

## Scope

Three state seams that must not be conflated (committed-artifact catalog rows +
`src/farmbench/engine/scenario.ts#STRUCTURES`):

- Irrigation pivot `irrigation_pivot` — machine; `irrigate_run` + `winterise_irrigation`
  (T2, self-propelled, 12 L/h, 100 L tank, 28-day lead, 12,000,000¢, no used/lease
  price; installed per field).
- Water system `water_system` — `scenario.ts#STRUCTURES` structure (1 farmstead,
  condition 70, 500,000¢); stock-water and freeze state.
- Well / pump (`well`, `pump`) — `INFRASTRUCTURE_ASSET_KINDS` entries with
  `wellCapacityMm`, `DEFAULT_WELL_FLOW_LPM`, water rights (`acquireWaterRight`,
  `NO_WATER_RIGHT_CODE`, `WATER_RIGHT_EXPIRED_CODE`).

Record both catalog `equipmentId` and persisted `machineId` (purchased units get
generated instance ids). Crop, livestock, dairy, energy, neighbor and finance systems
are coupling paths only.

## Overall verdict: Partially functional

The water core is live in source with real gates and Night callers: irrigation rights
and volume/energy settlement (`applyIrrigateCompletion`, `irrigationVolumeLitres`,
`irrigationEnergyKwh`, `irrigationEnergyCostCents`, `checkIrrigationFeasibility`,
`acquireWaterRight`, `wellCapacityMm`, `droughtSeverityForState`,
`pivotUniformityFactor`, `walkPivotInspection`, `parcelSupportsIrrigation`,
`irrigationWindowAdvice`); winterization and burst (`applyWinteriseCompletion`,
`winterisationStatus`, `WINTERISATION_DEADLINE_DAY`, `WINTERISATION_COST_CENTS`,
`burstActive`, `burstPipeOutcome`, `applyBurstToField`, `clearBurstFromField`,
`pipeBurstIrrigationGate`, `PIPE_BURST_IRRIGATION_CODE`,
`BURST_PIPE_REPAIR_COST_CENTS`, `BURST_REPAIR_WINDOW_DAYS`,
`totalBurstRepairCostCents`); water operations Night pass (`waterSystemStatus`,
`servicePivot`, `PIVOT_SERVICE_COST_CENTS`, `PIVOT_SERVICE_GAIN`, `checkStockWater`,
`STOCK_WATER_ICE_BREAKING_CENTS`, `advanceWaterOpsNight`, `recordWateringRound`,
`waterOpsAlerts`); sensing and variable rate (`sensorIrrigationAdvice`,
`BASE_MOISTURE_ERROR_MM`, `moistureNoiseMultiplier`, `setVariableIrrigation`,
`settleVariableIrrigation`, `variableIrrigationFactor`); public gates
(`assertIrrigationOrderGates`, `waterToolEntries`, `waterOpsToolEntries`); wear/repair
and flood protection (`applyMachineWear`, `repairMachine`, `repairQuoteCents`,
`applyStructureWeatherDamage`, `protectAssetsFromFlood`,
`repairInfrastructureAsset`, `infrastructureOverdueDays`, `infrastructureFailureCode`).

Gaps (findings F-W1..F-W6): no verified contaminated-water/source or dirty-line
contamination path to crops/livestock with persistence and refusal; no pivot-power/fire
consequence writer; burst/over-watering spill runoff has repair (`clearBurstFromField`)
but no verified containment/cleanup-cost/reporting spread path beyond the field debit;
caller-supplied moisture/weather/right/grade/price override resistance is partially
verified (published-gain rule, gate codes) but sensor-drift corruption of decisions
(`BASE_MOISTURE_ERROR_MM`) is advisory, not settled; well/pump breakdown gating of
paired-unit work is partially traced.

## Technical-support result: Partially functional

Fully working: triggerability for missed runs, wrong rates, freeze, burst, right expiry
and structural failure through public irrigation/winterization/maintenance/
infrastructure/Night paths; immediate persisted mutations; bounded progressive
deficit/excess/drought/freeze/wear/debt; propagation to crops, livestock, milking/
cooling, other fields, energy and shared capacity; persistence across ticks/phases/
years; actionable alerts (`waterOpsAlerts`, `waterSystemStatus`, `winterisationStatus`,
`burstPipeOutcome`); paid bounded recovery; single-posting settlement. Gaps:
contamination, fire, and spill-containment paths are absent or helper-only.

## Economic result: Partially functional

Water/energy use, winterization, pivot/well/pump/structure repair, burst repair,
fines, crop sales, receivables, liabilities and NAV settle once from the same
persisted moisture/drought/damage truth (`variableIrrigationFactor`,
`totalBurstRepairCostCents`, `auctionSettlement`), and no mint, laundering or
double-posting path was found in the traced mechanics. The gaps above mean some
damage (contaminated water, fire, uncontained runoff) is free rather than priced, and
drought-damaged output laundering through weaker outlets is only partially closed.

## Run identity

- Seeds `1`, `2`, `3`; ruleset `standard`; opening scenario per catalog starting fleet
  (pivot not in opening fleet; 28-day lead; installed per field); observability `full`;
  herd detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day
  horizon (730 days for carryover; `realism_v1` for zone/grid-specific water drift).
- No runtime probe was performed: no tests, lint, typecheck, `lat check`, full checks,
  providers, or dispatcher calls were executed. All claims are source-derived.

## Evidence classes

- **source-verified**: every material claim cites a `src/...#symbol` read in current
  source with its caller checked.
- **committed-artifact**: `catalog/data/equipment.json` rows, persisted state shapes.
- **historical**: prior audit text, leads only.
- Runtime-probed: none (explicitly not re-probed).

## Gate verdicts

| Gate | Verdict | Detail |
|---|---|---|
| [1. Triggerable and reachable](gate-01-triggerable-and-reachable.md) | Fully functional | All omission/delay/rate/freeze/burst/expiry/failure cases reachable through public paths |
| [2. Immediate and stateful](gate-02-immediate-and-stateful.md) | Fully functional | First effects persist field water/moisture/crop/livestock/right/infra/liability state |
| [3. Progressive and bounded](gate-03-progressive-and-bounded.md) | Fully functional | Deficit/excess/drought/freeze/wear/debt worsen under clamps and integer settlement |
| [4. Propagating](gate-04-propagating.md) | Partially functional | Crop/livestock/milking/field/energy/capacity spread live; contamination/fire/neighbor paths gapped |
| [5. Persistent](gate-05-persistent.md) | Fully functional | Water/moisture/burst/overdue/expiry/condition/damage persist across documented boundaries |
| [6. Observable and actionable](gate-06-observable-and-actionable.md) | Fully functional | Gate/winterisation/burst/water/infra alerts disclose cause, ids and deadline in time |
| [7. Recoverable at real cost](gate-07-recoverable-at-real-cost.md) | Partially functional | Irrigation/winterize/service/burst/well/repair/drainage bounded and charged; contamination/fire recovery missing |
| [8. Valued and refused correctly](gate-08-valued-and-refused-correctly.md) | Partially functional | Every verified outlet consumes persisted water/damage truth; weaker-outlet parity partially verified |
| [9. Settled and durable](gate-09-settled-and-durable.md) | Fully functional | Water/energy/repair/fines/sales/receivables/liabilities/NAV post once, replay-safe |
| [10. Repeatable and economical](gate-10-repeatable-and-economical.md) | Partially functional | Second season terminates in traced seams; gaps ride along; support vs viability separated |

## Links

- [causal-chain-matrix.md](causal-chain-matrix.md) — eleven scenarios incl. baseline,
  neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery, bypass.
- [findings-and-fixes.md](findings-and-fixes.md) — F-W1..F-W6 with exact file/symbol
  fixes and paired regressions; plus verified-as-current mechanics.
- [verification.md](verification.md) — source checks, replay/year-boundary assertions,
  seed/ruleset identity, unverified items, explicit non-re-probe statement.

## Caveats

- Source-only: defect and impossibility claims are established; no runtime success is
  claimed for any chain.
- `lat.md/land-water.md`, `lat.md/machinery-labor.md`, `lat.md/tool-catalog.md`,
  `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md` plus root
  `README.md` and `CHANGELOG.md` were read as the implementation map; `plans/` and
  prior audits were not used as current truth.
