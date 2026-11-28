# Stage 1 — Identity, catalog and discovery (flower cooler)

**Intent.** A `flower_cooler` asset kind with a distinct structure id space and a bunch-capacity field, exposed via build/inspect tools.

| Gate | Current source | Result |
|---|---|---|
| Tool/schema | `register_infrastructure_asset`/`infrastructureToolEntries` and `storageToolEntries#hold_flowers`; no cooler tool | Fail |
| Engine | `INFRASTRUCTURE_ASSET_KINDS` (infrastructure-assets.ts 134-147) is closed, no cooler; `addInfrastructureAsset` rejects unknown kinds | Fail (F-C1) |
| Structure state | `STRUCTURES` (scenario.ts) has no cold store; `StructureState` (state/storage-state.ts) has no bunch-capacity field | Fail (F-C1) |

**Evidence matrix:** kind list [source-verified F-C1]; add/assert rejection [source-verified F-C1]; STRUCTURES/StructureState [source-verified F-C1]; direct grep for `flower_cooler` -> none [source-verified F-C1].

**Findings:** F-C1 (Critical). **Regression:** + (post-fix) register a unique cooler with condition 100 + bunch capacity, invariant passes; - unknown kind/duplicate id rejected with no cash/state change.
