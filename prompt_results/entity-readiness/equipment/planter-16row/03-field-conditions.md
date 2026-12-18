# Stage 3: Best and worst field conditions

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | field/work-order tools publish soil temp, moisture and trafficability through `get_field_status`/`get_soil_report` |
| Reachable | PASS | agent can read conditions before booking; `trafficOverride` is an explicit, priced choice |
| Executed | PASS | `FIELD_NOT_TRAFFICABLE` at booking; nightly trafficability pause; forced work charged extra wear/fuel |
| Effective | PASS | mud ×2.5, frozen ×1.6, forced ×1.5 wear; frozen/mud fuel uplift; condition loss is persisted |
| Observable and recoverable | PASS | `soilTrafficabilityReason`, pause reasons, `FIELD_NOT_TRAFFICABLE` code |
| Settled and durable | PASS | `withRecomputedResale` recomputes value on every condition write; invariants at tick |
| Repeatable and economical | NOT VERIFIED | no seed executed |

## Complete trace

- **Public tool/action.** `get_field_status`, `get_soil_report`, `plant_field` (handler helper `createPlantingWorkOrder`) with optional `trafficOverride`.
- **Registration / availability.** Observation tools are phase `'*'`, so conditions are visible before each `M/A/E` booking; booking tools are phase-gated normally.
- **Handler / gate.** `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` computes `soilTrafficabilityReason(field.soil)` and refuses `(!field.trafficable || block !== 'trafficable') && !trafficOverride` with `FIELD_NOT_TRAFFICABLE` (lines 886–896; zoned path at 1842). `scheduler/index.ts#runScheduler` pauses an active order on `!field.trafficable` unless `trafficOverrideFor(order)` (lines 971, 1249, 1811, 1889). `machineGrounded`/`GROUNDED_CONDITION = 40` blocks binding of a grounded planter (`scheduler/machine-capability.ts`, lines 185, 641). Frost/soil-temperature stand failure is derived at booking (`plantingFrostStandFails`, lines 1580).
- **Engine mutation.** `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (lines 179–202): mud (`waterFraction ≥ 0.85`) → 2.5; frozen (`temperatureC < 2` or `freezing`) → 1.6; `trafficOverride` multiplies by `FORCED_WORK_WEAR_MULTIPLIER = 1.5`. `terrainFuelUplift` → 0.15 mud / 0.05 frozen + 0.10 forced; `applyMachineWear` caps at 5 points per event (lines 265–295). Night wear pass uses `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER = 4 : 0.5)` (`machinery-system.ts`, lines 438–440, 497–528). `withRecomputedResale` keeps NAV consistent with the new condition.
- **Scheduler / Night.** `machinery-system.ts#createMachinerySystem` nightly pass applies wear/breakdown/cold risk; `scheduler/index.ts#postWorkOrderCosts` prices fuel from `dieselQuoteCentsPerL` with terrain uplift (line 2569).
- **Persisted state / invariants / observation / ledger.** `machine.condition`, `mudWorkHours`, `weatherWearDeltaPct`, `field.trafficable`; `buildObservation`/`fieldDecisionProjection` publish trafficability and soil temperature/moisture; repair/fuel ledger postings from wear and burn.
- **Exact symbols / evidence.** `machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`, `#applyMachineWear`, `#machineGrounded`, `#GROUNDED_CONDITION`, `registry-work-order-planting.ts#createPlantingWorkOrder`, `scheduler/index.ts#trafficOverrideFor`, `soil.ts#soilTrafficabilityReason`. **Source-verified.**

## Entity-specific checks

- A wide 12.2 m implement cannot work unattached or without seed (stage 2); forcing it onto an untrafficable field is a deliberate, priced override, not a hidden bypass.
- Best/worst conditions translate into real condition and cash: the 9 ac/h capacity only pays off when the field is firm and dry enough to avoid the ×2.5 mud wear and the nightly ×4 cold wear.
- No runtime probe; agent visibility of soil temperature/moisture/trafficability is from the read tools' projection, not from an executed observation.

## Findings

None open at this stage.

Back to the [pack index](README.md).
