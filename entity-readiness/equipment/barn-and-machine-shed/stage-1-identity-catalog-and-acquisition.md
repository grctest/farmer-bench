# Stage 1 — Identity, catalog and acquisition

**Verdict: Partially functional.** The barn (2000 sq_ft / 70 / 2,500,000¢) and machine shed (3000 sq_ft / 70 / 2,000,000¢) resolve as two distinct, persisted `state.structures` entries, and protection/repair/sale tools are registered once each. There is no buy/build path for either structure and no owner-hour debit anywhere in their lifecycle; a sold barn or shed cannot be reacquired.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `repair_structure` (`tools/registry/machinery-repair.ts:297`, spread via `machineryToolEntries` at `tools/registry/machinery.ts:635`), `sell_structure` (`tools/registry/structures.ts:60`), `protect_flood_assets`/`get_structure_status` (`tools/registry/infrastructure.ts:540`, `:222`) each appear once in `TOOL_REGISTRY` (`tools/registry.ts:380-429`, uniqueness throw `:432-441`). |
| Reachable | Partial | Both structures are in the opening state; no `available`/`prerequisite` predicate blocks repair/sale/protection. No acquisition tool exists (BMS-06). |
| Executed | Pass | `invokeTool` validates (`runner/dispatcher.ts:1169`), normalizes (`:1385-1389`) and invokes; idempotency key `:775-793`. |
| Effective | Partial | Identity/resale persisted (`engine/state/storage-state.ts:9-24`); acquisition cannot debit cash or owner hours. |
| Observable + recoverable | Pass | `get_structure_status` exposes id/condition/capacity/resale/damage/protection (`tools/registry/infrastructure.ts:228-245`). |
| Settled + durable | Partial | Structures are in NAV (`engine/scoring.ts:465-468`); there is no build-posting ledger entry. |
| Repeatable + economical | Fail | After `sell_structure` the asset is gone with no reacquisition path (BMS-06). |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Barn is 2000 sq_ft, condition 70, 2,500,000¢; shed 3000 sq_ft, 70, 2,000,000¢; distinct ids | source-verified | `engine/scenario.ts#STRUCTURES` :60-76; copy at :500 | Confirmed |
| `StructureState` persists capacity/capacityUnit/condition/resaleValueCents | source-verified | `engine/state/storage-state.ts#StructureState` :9-24 | Confirmed |
| Storm/resale seam fields augment `StructureState` | source-verified | `engine/storage-logistics.ts` module augmentation :12-28 | Confirmed |
| Both IDs resolve to one registry entry each, correct phase/domain | source-verified | `tools/registry.ts#TOOL_REGISTRY` :380; `findTool` :471; `PLACEHOLDER_TOOL_NAMES` :565 | Confirmed; no duplicate/shadow (single `name:` hit each) |
| Construction/acquisition debits cash and owner hours once | source-verified | `tools/registry/infrastructure.ts#register_infrastructure_asset` :76-116; `engine/infrastructure-assets.ts#addInfrastructureAsset` :133-172 | **Fail** — registers an *infrastructure* asset, never `state.structures`; no ledger/owner-hour post |
| A second build cannot mint a duplicate/unpriced structure | source-verified | `engine/infrastructure-assets.ts#addInfrastructureAsset` :148-150; `engine/state/invariants.ts` :803-808 | Duplicate-id guard exists but no structure build path to exercise it |
| Structure tools visible only when prerequisites met | source-verified | `tools/registry.ts#availableToolsForState` :498-517 | No predicates on structure tools — always visible by phase (acceptable here) |
| Prior-audit status | historical | n/a | No prior barn/shed audit exists; no status inherited |

## Full trace

- **Public tool/action + exact schema.** `repair_structure` (domain `machinery`, phase `M/A/E`, action `repair_structure`) uses generated closed schema keyed by `repair_structure` in `tools/input-schema-fallbacks.json` (includes `structureId`, `structure_id`, `conditionGain`); `sell_structure` (domain `machinery`, phase `M/A/E`) schema keys `action`, `structureId` only (`sell_structure` entry); `protect_flood_assets` (domain `operations`, phase `M/A/E`) schema keys `action`, `assetId`, `fieldId`, `field_id`; `get_structure_status` (domain `operations`, phase `*`) schema keys `action`, `fieldId`, `structureId`.
- **Registration/availability predicate.** `TOOL_REGISTRY` is built once, sorted by `order`, wrapped for dry-run where applicable (`tools/registry.ts#TOOL_REGISTRY` :380-429). `providerVisibleTools` hides placeholders (`:520-522`). `exportToolSchemas` projects closed input schemas (`:586-645`). `availableToolsForState` applies phase + `available`/`prerequisite` + livestock-only filters (`:498-517`); none of the four structure tools declare a predicate. `normalizeToolArgKeys` mirrors snake aliases at the invoke boundary (`tools/registry-types.ts#TOOL_ARG_ALIASES` :206-269, `#normalizeToolArgKeys` :276-299); `structure_id` is not in the alias table but both structure handlers read it explicitly.
- **Handler.** `repair_structure` `tools/registry/machinery-repair.ts:306-393`; `sell_structure` `tools/registry/structures.ts:69-192`; `protect_flood_assets` `tools/registry/infrastructure.ts:546-564`; `get_structure_status` `tools/registry/infrastructure.ts:228-246`. Dispatcher validation: `runner/tool-validation.ts#validateToolArgs` :39-71 (generated tools validate against the broad domain schema, so handler aliases pass dispatch even when the provider schema omits them).
- **Engine mutation.** Opening mutation `engine/scenario.ts#buildStartingState` :500 copies both structure records. There is no engine function that appends a barn/shed structure; `addInfrastructureAsset` (`engine/infrastructure-assets.ts:133-172`) writes only `extendedSystems.infrastructure.assets`.
- **Scheduler/Night caller.** No build work order exists. Night structure wear is `engine/finance/household-night.ts#structuresWearNight` :13-29 (condition −0.5 every 30 days); it never changes ownership or count.
- **Persisted state + invariants.** `state.structures` (`engine/state/types.ts:365`); optional damage fields via `engine/storage-logistics.ts:12-28`. `assertStateInvariants` (`engine/state/invariants.ts#assertStateInvariants` :89) checks structure-id uniqueness (`:803-808`) and storage assignment compatibility (`:371-435`); `assertInfrastructureState` (`:146`) validates the separate infrastructure inventory. No invariant ties the two seams together.
- **Observation/alert.** `get_structure_status` (`tools/registry/infrastructure.ts:222-248`) and `projectInfrastructureView` (`engine/observe-views.ts:1191-1221`, condition/resale only). `grainStorageView` (`:282-330`) lists structures with free capacity for sq_ft units.
- **Ledger/NAV settlement.** `engine/scoring.ts#structureNavBasisCents` :259-265 and `#structureWriteDownCents` :268-281 price structures into NAV; `sell_structure` posts cash/structures/other_income-or-losses (`tools/registry/structures.ts:117-175`). No acquisition posting exists.
- **Exact source symbols.** `engine/scenario.ts#STRUCTURES:60`, `engine/state/storage-state.ts#StructureState:9`, `tools/registry.ts#TOOL_REGISTRY:380`, `tools/registry/machinery-repair.ts#repairToolEntries:29`, `tools/registry/structures.ts#structuresToolEntries:59`, `tools/registry/infrastructure.ts#infrastructureToolEntries:72`, `engine/infrastructure-assets.ts#addInfrastructureAsset:133`.
- **Evidence class.** All claims above are source-verified except the no-prior-audit note (historical) and the committed reference baseline (committed-artifact, read only from root `README.md`). No runtime probe was performed.

## Findings

- **BMS-06 (High)** — no acquisition/rebuild path for either structure.
- **BMS-11 (Low)** — `sell_structure` provider schema omits handler alias/transport keys (recorded in full in stage 7/10).
