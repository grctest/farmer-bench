# Skill, qualification and training.

## Scope

Verify `SPECIALTY_FOR_OPERATION` maps till, plant, fertilize, harvest, haul, transport, roll, mulch, stone_pick, bale_straw, forage operations, irrigate and construct to `machine_operator`, and that no other specialty silently covers those operations. Check that `operatorQualifiedForOperation` verifies both the worker's specialty and minimum skill (0.6) before a work order binds, that coaching or training raises skill measurably, and that a low-skill operator behaves differently in loss and breakdown risk from a high-skill one. Note that unlike the spray hand, this role has no spray/WPS certification requirement — confirm no false gate is imposed.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `scheduler/index.ts#SPECIALTY_FOR_OPERATION` maps till, plant, fertilize, harvest, haul, transport_machine, roll, mulch, stone_pick, bale_straw, mow_forage, rake_forage, bale_forage, irrigate_run, construct → `machine_operator` | source-verified | Pass |
| Reachable | `workforce.ts#attemptCertification` (seeded exam, `CERT_EXAM_IDS` includes `equipment_training`), `labor-training.ts#train_worker` (+0.1 skill) | source-verified | Pass |
| Executed | `operatorQualifiedForOperation` verifies specialty + skill ≥ 0.6 + `equipmentOperationSafetyGate` | source-verified | Pass |
| Effective | `workforce.ts#workerSkillFactor` prices operator skill into harvest settlement (`crop-completion-harvest.ts`) | source-verified | Partial |
| Observable | `manage_workforce action=status` publishes minSkill; `get_worker_performance` publishes score | source-verified | Pass |
| Settled | skill/cert state persists on `WorkerState` / seam | source-verified | Pass |

## Trace

- Operations are mapped only to `machine_operator` (no other specialty covers
  them).
- `operatorQualifiedForOperation` checks `seam.specialty === 'machine_operator'`
  and `worker.skill >= WORKER_SPECIALTIES.machine_operator.minSkill (0.6)`, then
  `equipmentOperationSafetyGate`.
- No spray/WPS certificate gate is imposed on non-spray machine operations; the
  safety gate explicitly exempts `spray`, `milking`, `haul` and
  `transport_machine` (each keeps its own authority).
- **Caveat:** `equipment_training` is a real earned-certificate gate for
  till/plant/harvest/etc. (F-09); it is not the false spray gate the prompt
  warns about, but it adds a 6,000c exam cost to reachability.
- **Gap (F-01):** skill affects harvest lot value (`workerSkillFactor`) but not
  machine breakdown (`breakdownHazard`) or wear (`applyMachineWear`), so a
  low-skill and high-skill operator have identical breakdown risk on the same
  machine.

## Outcome

**Partial.** Qualification and training are live; skill does not modulate
breakdown risk as described (F-01), and the extra `equipment_training` gate is
undocumented (F-09).

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: partial
