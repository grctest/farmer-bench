# Stage 7 — Daily chores (`walk_guardian_dogs`)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Findings GD-02, GD-05.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `walk_guardian_dogs` in `SPECIES_CHORES`, not `CARE_TASK_SPECS` | `species-husbandry.ts:136-142`, `care.ts:19-35` | source-verified |
| Chore exposes exact schema, binds labour, charges 800¢ once | `tools/registry/species-husbandry.ts:44`, `species-husbandry.ts:287` | source-verified |
| Chore mutates persisted state the seam consumes (`guardianWalk*` stamp) | `species-husbandry.ts:287-311`, `predation.ts:406-413` | source-verified |
| Redundant legacy control refresh | `species-husbandry.ts:302-311` vs `predation.ts:399-401` | source-verified |

## Full trace

- **Public tool/schema:** `perform_species_chore choreId=walk_guardian_dogs` (`tools/registry/species-husbandry.ts:44`).
- **Registration/availability:** requires an owned dog herd and worker capacity.
- **Handler:** `performSpeciesChore` (`species-husbandry.ts:287`) stamps the walk, charges wages once, and also refreshes a legacy `guardian_dog` control (GD-05, ignored by `predationRisk`).
- **Engine mutation:** `guardianWalk*` stamp → `assignedGuardianReduction` → predation risk.
- **Scheduler/Night:** stamp persists; risk recomputed nightly (`predation.ts:364`).
- **Persisted state/invariants:** walk stamp; `state/invariants.ts:104`.
- **Observation/alert:** chore due state in `buildObservation`.
- **Ledger/NAV:** wage once per walk; blocked chore posts nothing and is recoverable.
- **Exact symbols:** `SPECIES_CHORES` `species-husbandry.ts:100/:136`; `performSpeciesChore` `:287`; `assignedGuardianReduction` `predation.ts:268`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Walk chore live and consequential (pass). `CARE_TASK_SPECS` citation wrong (GD-02). Redundant legacy refresh (GD-05). Blocked chore recoverable (pass at source).
