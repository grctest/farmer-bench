# Stage 1 — Identity, catalog and acquisition

**Verdict: Fully functional**
Seed `barn-shed-audit-2026` (recorded, not executed) · ruleset `realism_v1` · horizon 365 days / 1,460 ticks · evidence class: **source-verified** unless noted.

## Claim → symbol → evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Barn is a distinct persisted asset (2,000 sq_ft, condition 70, 2,500,000¢) | `src/farmbench/engine/scenario.ts#STRUCTURES` (barn entry, lines 113–121) | source-verified | pass |
| Shed is a distinct persisted asset (3,000 sq_ft, condition 70, 2,000,000¢) | `src/farmbench/engine/scenario.ts#STRUCTURES` (machine_shed entry, lines 122–129) | source-verified | pass |
| `StructureState` persists footprint, condition, resale, optional infra link | `src/farmbench/engine/state/storage-state.ts#StructureState` (lines 11–37); `src/farmbench/engine/storage-logistics.ts` module augmentation adds `stormDamagePct`, `floodProtected*` | source-verified | pass |
| Opening state stamps a stable full-condition basis on both | `src/farmbench/engine/scenario.ts` line 785 (`applyStructureConditionWrite`); `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` (540–552) | source-verified | pass |
| Build prices from a published table and debits cash + owner hours once | `src/farmbench/tools/registry/structures.ts#structuresToolEntries` (`build_structure`, order 46.7); `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_BUILD_SPECS` (347–366) | source-verified | pass |
| A second build of an existing id is refused; unknown kind refused | `structures.ts` lines 518–524 `DUPLICATE_STRUCTURE`, 510–517 `UNKNOWN_STRUCTURE_KIND` | source-verified | pass |
| Structure tools are registered exactly once and provider-visible | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (line 844) with `structuresToolEntries` (line 143); uniqueness asserted at 907–917; `providerVisibleTools` (968–969) | source-verified | pass |
| Catalog equipment ids resolve to real rows (no caller-invented implement) | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (191–224) | source-verified | pass |
| Opening bases diverge from the build spec | `scenario.ts#STRUCTURES` resale at cond 70 vs `infrastructure-assets.ts#STRUCTURE_BUILD_SPECS` `fullResaleValueCents` | source-verified | caveat → finding BS-OPEN-NAV-BASIS |

## Complete end-to-end trace

- **Public tool / action and schema.** `build_structure` (domain `operations`, phase `M/A/E`, order 46.7) declares a closed `inputSchema`: required `structureKind` ∈ {`barn`,`machine_shed`,`grain_bin_hopper`,`flower_cooler`}; optional `sqFt`, `capacityBu`, `contractorId`; `additionalProperties: false` (`structures.ts` lines 366–379). `sell_structure` (domain `machinery`, order 46.6) is schema-less and receives the generated fallback schema whose keys include `structureId` (`src/farmbench/tools/input-schema-fallbacks.ts` line 945); `sell_structure` ignores eight price-like and two transport keys (`structures.ts#IGNORED_STRUCTURE_PRICE_ARGS`, lines 28–43). No placeholder or shadow registration exists.
- **Registration and availability predicate.** `TOOL_REGISTRY` sorts ordered tools by fractional order and asserts unique names; both entries have no `available`/`prerequisite` gate and run in `M/A/E`, so `src/farmbench/tools/registry.ts#availableToolsForState` (1054–1088) admits them in the opening state.
- **Handler.** `structures.ts` lines 380–599: validates kind, rejects duplicate id, rejects `sqFt` outside `(0, spec.sqFt]`, prices `costCents = round(spec.costCents * sqFt/spec.sqFt)` and `fullResaleValueCents` similarly, charges `spec.ownerHours` (or 0 with a valid contractor) to `extendedSystems.wellbeing.workedHoursToday`, and appends via `buildFixedStructure`.
- **Engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#buildFixedStructure` stamps `fullResaleValueCents`, condition 100 and the footprint; cash moves by a balanced ledger posting through the shared ledger authority.
- **Scheduler / Night caller.** None for acquisition itself; a construct work order is a separate scheduled path (`registry-work-orders.ts` lines 838–895, operation `construct`).
- **Persisted state and invariants.** `state.structures` entries are checked by `assertStateInvariants` → `assertUniqueIds` (`invariants.ts` lines 132, 1371–1372), `assertConditions` (`invariants-extra.ts#assertConditions`, 872–897) and `assertStorageAssignments` (`invariants.ts` 809–901); the dispatcher runs invariants on post-invoke state (`src/farmbench/runner/dispatcher.ts` line 1620).
- **Observation / alert.** `get_structure_status` (`infrastructure.ts` lines 475–503) publishes id, name, condition, capacity, unit, resale and `enablingTool: repair_structure`; `projectInfrastructureView` publishes the same in `observation.infrastructure` (`observe-views.ts` 2822–2841).
- **Ledger / NAV settlement.** Build cost and cash post through `postLedgerEntry`; NAV counts both structures through `src/farmbench/engine/scoring.ts#structureNavBasisCents` (431–437) with the signed `structureWriteDownCents` quality adjustment (440–458).
- **Evidence class.** All of the above are **source-verified**; catalog ids are **committed-artifact** (`catalog/data/equipment.json`); no dispatcher call was made.

## Notes

The two ids are not aliases: `barn` and `machine_shed` are separate array entries with different footprints and resale values. The opening basis is derived as `resaleValueCents * 100 / condition` (≈3,571,428¢ for the barn), while `STRUCTURE_BUILD_SPECS` publishes 2,500,000¢ as the *full-condition* resale for a newly built barn — see BS-OPEN-NAV-BASIS in `findings-and-fixes.md`.
