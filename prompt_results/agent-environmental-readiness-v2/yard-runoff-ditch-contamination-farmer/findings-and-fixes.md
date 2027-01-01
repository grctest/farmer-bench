# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/environmental-prompts/78-yard-runoff-ditch-contamination-farmer.md`.

Method: `source-verified` plus fixed-seed probes (seed 1 stages 1–4, wet seed 3
stage 5), outputs in `probes/`.

## Severity-ranked findings

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | High | `src/farmbench/engine/automation.ts#advanceDrainageNight` hardcodes `yardRunoffTowardDitch: containment?.yardRunoffTowardDitch ?? false` and `contained: containment?.contained ?? true`; the only live caller `src/farmbench/engine/scheduler/index.ts:2326` calls `runNightAutomations(state, completedClock, seed)` with no `DrainageContainmentInput`. `yardRunoffRouting` is therefore dormant on every live Night. | Add a persisted yard record (e.g. `state.yard: { contained: boolean; distanceToDitchM: number; ... }`) and have `advanceDrainageNight` default from that state rather than literals; pass the persisted record into `runNightAutomations` from the scheduler. Keep the explicit arg as an override only. |
| F-02 | High | `src/farmbench/engine/tile-drainage.ts#yardRunoffRouting` is driven by two caller booleans (`yardRunoffTowardDitch`, `contained`); there is no containment state in `FarmState` and no public tool to set it (0 of 520 tools match yard/containment/ditch). `contained: false` routes even at `rainMm: 0` (risk 0.3). | Replace the flags with state-derived inputs: yard containment and ditch geometry from a new `YardState`, and gate routing on rainfall (`rainMm >= threshold`) or `runoffNutrientLossKgHa > 0`. Expose a `set_yard_containment` tool that mutates the persisted yard record. |
| F-03 | High | `contaminationRisk` returned by `yardRunoffRouting` is discarded by `advanceDrainageNight`; routing writes no compliance violation, no ledger entry and no complaint. `causalComplaintSignals` (`community.ts:1262`) only raises a `runoff` complaint from `erosionLossKgHa > 25` or a `manure_runoff` violation, neither written by routing. | Persist the contamination event (e.g. `extendedSystems.compliance.violations.push({ kind: 'yard_runoff', ... })`) and/or a `yardRunoffEvent` record; post a cleanup/compliance cost to the ledger; feed `contaminationRisk` to `recordNeighbourComplaint(state, nearestSensitiveNeighbour(state).id, clock, { kind: 'runoff', magnitude })`. |
| F-04 | High | The `YARD_RUNOFF_TO_DITCH` notice maps via `noticeEnablingTool` to `contain_spill` (`observe-alerts.ts:5702`), but `contain_spill` (`tools/registry/operations.ts:402`) requires an existing `state.extendedSystems.waste.spills` id; routing creates no spill record, so the tool returns `UNKNOWN_ID`. No action can remediate the notice. | Either create a spill/yard-runoff event record that `contain_spill` can consume, or register a real remediation tool (`set_yard_containment`) and change the `NOTICE_TOOL_BY_CODE` mapping for `YARD_RUNOFF_TO_DITCH`. |
| F-05 | Medium | `yardRunoffRouting` never invokes `waterwayConveyanceShare` / `waterwaySedimentLossKgHa`; `drainageNightEffects` returns no sediment or conveyance field. The live conveyance seam (`agronomy.ts:1550`, `observability.ts:2631`) is field-only. | Add a yard conveyance term (e.g. derive ditch delivery from yard distance/containment and the existing `waterwaySedimentLossForField`) and include it in `DrainageNightEffects` and the sediment debit on the Night/agronomy settlement. |
| F-06 | Medium | Orientation exposes field rain (`get_observation` `rainMmLast24h`/`rainMmLast48h`) but no yard containment state, no yard ditch proximity and no last-rain-event record; `get_drainage_status` and `get_drainage_risk` omit all three. | Add a `yard` block to `get_observation` / `get_drainage_status` with `contained`, `distanceToDitchM`, `lastRainDay`, `lastRainMm`, `contaminationRisk` and `enablingTool`. |
| F-07 | Medium | `runoffForField` (`soil.ts:1394`) returns `{ phosphorusKgHa: 0, potassiumKgHa: 0 }` for unmanaged fields, so the `useRunoffAuthority` nutrient term in `contaminationRisk` is 0 on a default yard. | Include yard storage/silage-effluent nutrient load in the runoff authority rather than relying only on crop-stand/residue management. |
| F-08 | Low | `advanceDrainageNight` (`automation.ts:334`) is not exported; the seam can only be exercised through `runNightAutomations`. | Export the seam (or a thin `applyDrainageNight` wrapper) so probes and tests can target the live path directly. |
| F-09 | Low | `WATER_SETBACK_MIN_DISTANCE_M` / `fieldSetbackDistancesFromFeatures` (`community.ts:917`, `water-rights.ts:1503`) are used by `waterSetbackGate` for spray/irrigation setbacks; they do not feed yard runoff. | Reuse the water-setback geometry for the yard-to-ditch distance once a yard record exists, or explicitly document it as out of scope. |

## Regression scenarios

Each fix needs a positive and a negative test in the existing suite:

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| F-01/F-02 | Persisted `yard.contained = false` + wet Night routes and emits a consequence | `yard.contained = true` Night routes nothing; dry Night routes nothing |
| F-03/F-04 | Routed Night records a violation/complaint and posts cost; remediation tool clears the event | Contained yard has zero violations and zero cost; `contain_spill` on an unrelated id stays `UNKNOWN_ID` |
| F-05 | Routed yard feeds a non-zero waterway sediment/contamination value | Contained yard leaves `waterwaySedimentLossForField` unchanged |
| F-06 | `get_observation` returns yard containment, ditch distance and last rain day | Fresh contained run reports contained: true and the readout matches state |
| F-07 | Yard with stored effluent/nutrient load raises contamination risk | Empty yard leaves the nutrient term at 0 |

## Notes

- Prior static-only report contents were replaced: this run re-derives findings
  from the current tree and executes fixed-seed probes.
- No source, catalog, config, test or `lat.md` file was modified.

## Implementation status

Implemented on 2026-12-30 from the findings above. Targeted tests passed; the
full suite and golden regeneration were intentionally not run.

| Id | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/automation.ts#advanceDrainageNight` now reads `state.yard` (via `yardRunoffStateForFarm`) and defaults to uncontained; `src/farmbench/engine/scheduler/index.ts:2420` passes the persisted yard into `runNightAutomations`; `src/farmbench/engine/state/types.ts#ExtendedFarmSystems.yard` | `yard-runoff-ditch-contamination.test.ts` wet-night positive and contained negative cases pass |
| F-02 | High | Implemented and verified | `src/farmbench/engine/tile-drainage.ts#yardRunoffRouting` derives containment/ditch geometry from state, gates on `YARD_RUNOFF_RAIN_THRESHOLD_MM` or nutrient load; `set_yard_containment` registered in `tools/registry/operations.ts`; arg surface in `tools/input-schema-fallbacks.ts` | dry-yard no-route assertion; `set_yard_containment` tool call returns OK |
| F-03 | High | Implemented and verified | `advanceDrainageNight` records `yard_runoff` violation (`engine/compliance.ts`, `state/compliance-state.ts`), posts cleanup ledger debit, files a once-per-season `runoff` complaint + `COMPLAINT_RUNOFF` notice, persists risk/sediment stamps | wet-night test asserts violation, NAV delta < 0, complaint record |
| F-04 | High | Implemented and verified | `observe-alerts.ts` `NOTICE_TOOL_BY_CODE.YARD_RUNOFF_TO_DITCH` → `set_yard_containment`; inline notice `enablingTool`; new tool flips persisted containment and prices install | test asserts mapped and inline enablingTool; `contain_spill` unrelated id still returns `NOT_FOUND` (raw `UNKNOWN_ID`) |
| F-05 | Medium | Implemented and verified | `yardRunoffConveyanceShare`, `yardRunoffSedimentLossKgHa`, `YardRunoffRouting` fields, `DrainageNightEffects.yardRunoff`, waterway condition degradation in `advanceDrainageNight` | wet-night test asserts `lastSedimentLossKgHa > 0` and contained case leaves no violation/risk |
| F-06 | Medium | Implemented and verified | `yardRunoffObservation` exposed in `buildObservation` (`state/observe.ts`), `get_drainage_status` (`tools/registry/infrastructure.ts`), `get_drainage_risk` (`tools/registry/observability.ts`) | orientation test asserts observation and drainage status yard blocks |
| F-07 | Medium | Implemented and verified | `yardEffluentNutrientLoadKgHa` from livestock/stored manure/spills feeds `runoffNutrientLossKgHa` in `advanceDrainageNight` and `drainageNightEffects` | wet-night test asserts contamination risk > 0 on default herd |
| F-08 | Low | Implemented and verified | `advanceDrainageNight` exported from `engine/automation.ts` | exercised by tests and live scheduler path |
| F-09 | Low | Implemented and verified | `yardRunoffStateForFarm` derives default yard-to-ditch distance from `fieldSetbackDistancesFromFeatures` / `field.distanceToWaterM`; `yardRunoffObservation` publishes it | orientation test asserts distance > 0 |

### Intentional behavior/state changes

- A default opening yard is uncontained; wet nights now persist `state.yard` and
  can emit `YARD_RUNOFF_TO_DITCH` / `COMPLAINT_RUNOFF`, add a `yard_runoff`
  compliance violation and post a cleaned runoff debit. Existing canonical
  golden hashes were **not** regenerated per the operator speed directive; any
  snapshot/golden expecting the previous dormant state is intentionally out of
  date.
- `lat.md/land-water.md#Drainage` and `lat.md/environmental-systems.md#Manure
  management` were updated to describe the live state-derived routing.
