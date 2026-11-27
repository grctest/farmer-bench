# Stage 1 — Identity, catalog and acquisition

Persona: seed `farmer-bench-audit-ftw-37`, `standard`, opening `standard`, 365 days / 1460 ticks. Runtime not re-probed.

## Evidence matrix

| Claim | Class | Symbol / location | Gate |
|---|---|---|---|
| `fuel_tank` is 2000 L, condition 80, 300000¢ | source-verified + committed-artifact | `engine/scenario.ts#STRUCTURES:60-92` | Exposed/Effective |
| `water_system` is one farmstead unit, condition 70, 500000¢ | source-verified + committed-artifact | `engine/scenario.ts#STRUCTURES:93-100` | Exposed/Effective |
| Both are distinct `StructureState` records in `state.structures` | source-verified | `engine/state/storage-state.ts#StructureState:9`; `scenario.ts:500`; `engine/state/types.ts:365` | Reachable/Settled |
| Opening clone does **not** stamp `fullResaleValueCents` | source-verified | `scenario.ts:500` vs `scenario.ts:349-371` (machines do stamp it) | Settled |
| No acquire/build tool for either utility | source-verified | registry has no `buy_structure`/`build_structure`; only seeded | Reachable |
| Duplicate id cannot be minted via root-storage builder | source-verified | `tools/registry/operations.ts:409-414` `DUPLICATE_ID` | Effective |
| Both assets appear in NAV structure bucket | source-verified | `engine/scoring.ts#structureNavBasisCents:259`, `#computeDetailedNav:465` | Settled |

## Full trace

- **Public tool/action + exact schema.** There is no public acquisition tool. The identity is consumed indirectly by `sell_structure` (`action: 'sell_structure'`, schema keys `structureId`/`structure_id`, hand-written-free fallback from `input-schema-fallbacks.json`) and `repair_structure` (`conditionGain`, `structureId`). Read path: `get_observation({mode:'...'})`, `get_machinery_status` (`phase: '*'`).
- **Registration / availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts:380`) assembles `structuresToolEntries` (`registry.ts:123`), `repairToolEntries` via `machineryToolEntries` (`registry/machinery.ts:635`), `refuelToolEntry` (`machinery.ts:1506`). `availableToolsForState` (`registry.ts:498`) applies only phase/domain/`prerequisite` — no utility-specific predicate; `sell_structure`/`repair_structure` are visible in M/A/E. `providerVisibleTools` (`registry.ts:520`) and `exportToolSchemas` (`registry.ts:586`) include them (not placeholders).
- **Handler.** `scenario.ts#buildStartingState:302` seeds `structures`; `sell_structure` handler `tools/registry/structures.ts:63-192`; `repair_structure` handler `tools/registry/machinery-repair.ts:300-394`.
- **Engine mutation.** Seed clone at `scenario.ts:500`; disposal removes the record (`structures.ts:164-166`); wear decrements condition monthly (`engine/finance/household-night.ts#structuresWearNight:13-28`).
- **Scheduler / Night caller.** `runNightDomainPasses` / finance Night composer calls `structuresWearNight` (`lat.md/finance-night.md#lifecycle-and-household`). No scheduler work order binds either structure.
- **Persisted state + invariants.** `FarmState.structures` (`engine/state/types.ts:365`); id uniqueness checked in `engine/state/invariants.ts:803`; storage occupancy/unit checks at `invariants.ts:370-435` (diesel lot L-001 has no `storageStructureId`, so it is not bound to the 2000 L structure).
- **Observation / alert.** `buildObservation` (`engine/observe.ts:1669`) has no structure-level fuel/water view; `get_machinery_status` publishes machine tanks, not the utility.
- **Ledger / NAV settlement.** `scoring.ts#structureNavBasisCents:259` and `#structureWriteDownCents:268`: with no `fullResaleValueCents`, 300000 is treated as the *full* basis and a 20% condition write-down is applied → 240000 NAV contribution; water → 350000. `sell_structure` derives `grossCents = fullValue × condition/100` (`structures.ts:46-55`) → same 240000/350000 at opening.
- **Evidence class.** All rows above are `source-verified` except the literal catalog numbers, which are `committed-artifact` (source data, not a runtime probe).

## Stage verdict

**Partially functional.** Distinct persisted identities pass Exposed/Reachable/Settled. The advertised resale amounts are not the live realized/NAV amounts (finding `FTW-06`), there is no acquisition path that debits cash and owner hours (`FTW-15`), and the 2000 L capacity is not enforced by an invariant on inventory (`FTW-11`).
