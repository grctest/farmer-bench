# Stage 05 — Management practices: best and worst

**Stage verdict:** Partially functional (F-06 Medium).
**Evidence class:** source-verified. No runtime probe.

## Scope

Verify seedbed/population/depth practice, hive density, scouting + label/PHI/REI
compliance, a crop-scoped flower cutter used at grade, and the blocked-work
recovery path; and that a combine or grain header cannot cut this crop.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Seedbed / depth | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; population checked against `seed-populations.ts` band (12,000–35,000 seeds/ac) in the planting tool | source-verified |
| Planting clean-out | `src/farmbench/tools/work-order-planning.ts` planning gates; residual carryover via `application-constraints.ts` | source-verified |
| Hive density | `src/farmbench/engine/bees.ts#pollinationHiveDeficit`, `#requiredHivesPerAcre`; `manage_bees` tool; `pollinationPlan` in field status | source-verified |
| Spray compliance | `src/farmbench/tools/registry/field-work.ts#spray_field` → `spray_field` order; scouting gate `sprayThresholdBlock`; label/PHI via `application-constraints.ts`; REI via `reiEntryOutcome` | source-verified |
| Bloom spray hazard | `bloomSprayHiveRisk` advisory in the readout; not a hard refusal (documented as advisory) | source-verified |
| Flower cutter | `src/farmbench/catalog/data/equipment.json` → `flower_cutter` (capabilities `harvest`/`cut_flowers`, `crop_scope: ['cut_flowers','sunflower_flowers']`); `src/farmbench/tools/registry/machinery-configure.ts#configure_machine` binds it | source-verified |
| Combine / header refusal | `src/farmbench/engine/scheduler/machine-capability.ts` (crop id → `flowerHarvestHeaderAllowed` fails; `flowerCutterBound` must be true) and `src/farmbench/tools/registry-work-order-harvest.ts` rejects a wrong-scope `machineId` at order time | source-verified |
| Harvest crew | `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR.sunflower_flowers` (crew 3, 8 h/ac, 32,000 c/ac); `handHarvestCrewCovers` → `QUEUED` with `HAND_HARVEST_CREW_REQUIRED` when short | source-verified |
| Cut labour / PPE | `src/farmbench/engine/labor.ts#postFlowerCutLabour` (employed worker, `flowerCutPPEStocked`, daily shift cap, per-field key) | source-verified |
| Recovery | Queued orders keep `status:'queued'` with `pausedReason`; refuses via `enablingTool` (`repair_structure`, `build_structure`, `hire_worker`, `buy_ppe`) | source-verified |
| Observation | `get_field_status` (water/nutrient stress, trafficability, disease), `get_observation` pollination/alerts | source-verified |

## Verified reality

- Best practice (prepared warm seedbed, correct population, hives at bloom,
  scouting, label compliance, flower cutter + crew) is real and changes
  persisted stand/crop state.
- A grain combine or non-flower header is blocked by both order-time and
  dispatch-time gates; `flower_cutter` with the crop scope is required.
- Hired hive cost/benefit: hives raise `biologicalYieldPerAcre` (F-02 notes the
  grade is not affected).
- `get_field_status` lacks the stem-quality outlook (F-06).

## Findings

- F-06 (Medium) — no flower quality outlook in `get_field_status`
  (see stage 07).
- F-01 (High) — a bloom storm after spraying has no damage effect (cross-ref).
