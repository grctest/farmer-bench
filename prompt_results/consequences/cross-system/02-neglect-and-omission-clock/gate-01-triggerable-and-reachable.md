# Gate 1 - Triggerable and reachable

**Verdict: PASS**

- Evidence class: source-verified.
- Public surface: care/chore actions via `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, animal care `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, waste `collect_waste`/`contain_spill` in `src/farmbench/tools/registry/operations.ts`, machinery `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` and `#repairToolEntries`, work orders `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`.
- Availability: `src/farmbench/tools/registry.ts#availableToolsForState` (livestock mutations gated on `hasDomain(state,'livestock')`).
- Omission is reachable by simply not calling: the Night systems advance clocks regardless (`src/farmbench/engine/tick.ts#runTick` -> `src/farmbench/engine/systems.ts#createStandardSystems`).
- Persisted clock fields exist: `src/farmbench/engine/state/herd-state.ts#HerdState.care`, `#missedMilkings`; `src/farmbench/engine/state/field-state.ts#FieldState`; `src/farmbench/engine/state/types.ts` waste `lastCollectionDay`/`lastCollectionYearIndex`; machine `engineHours`/`lastServiceEngineHours`.

No advisory-only clock was counted as a consequence.
