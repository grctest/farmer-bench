# Gate 4 — Propagating

**Gate verdict: PASS for the wired paths; the boom-spill and residue-outlet propagations cannot occur.**

## Propagation paths (source-verified)

| From | To | Mechanism | Source |
|---|---|---|---|
| Sprayer/tractor breakdown | Same spray order | `broken` set via `workingMachineId` (sprayerMachineId preferred) → order paused | [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] |
| Unclean changeover | Next spray refused | persisted residue mode ≠ incoming mode → `UNCLEANED_CHANGEOVER` | [[src/farmbench/engine/sprayer-hygiene.ts#changeoverReason]] |
| Override + contamination hit | Field and machine efficacy | `contaminationByField` and `contaminationByMachine` → `sprayEfficacyMultiplier` on later sprays | [[src/farmbench/engine/crop-operations.ts#applySprayWorkOrder]], [[src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField]] |
| Drift | Neighbour | `recordDriftComplaint` → neighbour standing | [[src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints]] |
| Pollinator bloom | Apiary / efficacy | 10% efficacy cut without an active notice; bees read notices | crop-operations, [[src/farmbench/engine/bees.ts]] |
| REI | Worker entry | `reiEntryOutcome` blocks or converts to illness/violation | [[src/farmbench/engine/crop-interventions.ts#reiEntryOutcome]] |
| Resistance | Later passes | `resistanceStampAfterPass`, `crossFieldResistanceUplift` | [[src/farmbench/engine/application-constraints.ts]] |
| Herbicide carryover | Later planting | `herbicideCarryover` → plant-back wait at `plant_field` | planting path |
| Sprayer failure | Shared capacity | Machine slot held; `CAPACITY_SHORTFALL` names contractor hire | scheduler |
| Residue | Buyer | **not propagated**: no outlet calls the refusal | [[src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal]] |
| Boom spill | Water/soil/worker | **not propagated**: no writer | [[src/farmbench/engine/sprayer-hygiene.ts#recordBoomSpill]] |

## Evidence

Source-verified. No runtime probe.
