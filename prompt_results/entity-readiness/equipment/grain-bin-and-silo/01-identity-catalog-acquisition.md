# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional.** The hopper bin resolves as one unambiguous 1000 bu structure with a persisted condition/resale, and acquisition charges cash once with a duplicate guard. The `silo` resolves only as an infrastructure asset, never as a storage structure, so the persona cannot store grain "in the silo" under its own id.

Persona: seed `gb-audit-2026` (analysis lens), standard ruleset, opening state of `src/farmbench/engine/scenario.ts`, 365-day horizon. No runtime probe (dispatcher not re-run).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| One `grain_bin_hopper` structure, "Grain bin (hopper)", capacity 1000 bu, condition 70, resale 800,000c | `src/farmbench/engine/scenario.ts#STRUCTURES:131-137` | source-verified |
| Resale 800,000c is the value *at condition 70*, not a full-condition basis | `applyStructureConditionWrite` recompute at `scenario.ts:785-787`; `assetFullConditionValueCents` at `machinery.ts:492-498` | source-verified |
| `grain_bin` and `silo` are distinct infrastructure kinds, due days 160/210 | `scenario.ts#OPENING_INFRASTRUCTURE:190-196`, `:818-830`; `infrastructure-service.ts#INSPECTION_DUE_DAY:41-55` | source-verified |
| `StructureState` persists `infrastructureAssetId`, prep stamp, capacity/condition/resale | `src/farmbench/engine/state/storage-state.ts#StructureState:11-37` | source-verified |
| Grain-handling profiles load/validate safely; capacity model reads catalog profiles | `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog:88-94`, `#parseGrainHandlingCatalog:97-122` | source-verified |
| Storage tools exposed in the storage domain; bin prep/store/aerate/enter/move are one `manage_storage`/`store_grain` pair | `src/farmbench/tools/registry/storage.ts#storageToolEntries:2344-2406` | source-verified |
| Build path charges cash, refuses duplicate id, links a *new* bin to a `grain_bin` asset | `structures.ts#build_structure:445-509`; `infrastructure-assets.ts#buildGrainBinStructure:844-905` | source-verified |
| No `silo` entry in `STRUCTURES`; silo appears only in `INFRASTRUCTURE_ASSET_KINDS` | `scenario.ts#STRUCTURES:113-162`; `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:162-179` | source-verified |

## Complete trace

- **Exposed.** `TOOL_REGISTRY` uniqueness is asserted at construction (`tools/registry.ts#TOOL_BY_NAME:908-917`); `providerVisibleTools` filters admitted tools (`:962-969`). `store_grain`, `manage_storage`, `build_structure`, `register_infrastructure_asset`, `get_structure_status` are registered and provider-visible (source-verified). Storage domain activates whenever `state.structures` is non-empty (`engine/active-domains.ts:22-24`), true at opening (source-verified).
- **Reachable.** `availableToolsForState` (`tools/registry.ts:1054-1088`) admits storage-domain tools in M/A/E phases; `store_grain` phase `M/A/E` (`storage.ts:2413`). Cash at opening covers prep and build; no certification gate applies (source-verified).
- **Executed.** `store_grain` resolves the lot and structure by persisted id, rejects missing ids with `VALIDATION_ERROR` (`storage.ts:2416-2434`). `build_structure` uses `buildGrainBinStructure`, which posts one `structures`/`cash` ledger entry and refuses an existing `grain_bin_hopper` id with `DUPLICATE_STRUCTURE` before any debit (`structures.ts:462-468`; `infrastructure-assets.ts:856-875`) — source-verified. Dispatcher post-invoke invariants run at `runner/dispatcher.ts:1620` (source-verified) but were not re-probed.
- **Effective.** The opening structure's capacity/condition/resale are persisted in state and consumed by `storageCapacityAvailable` (`storage.ts:2531-2534`) and `structureResaleValueAtCondition` (`structures.ts:176-183`). The 800,000c is the condition-70 gross, not an unattainable full-value anchor (source-verified).
- **Observable and recoverable.** `get_structure_status` publishes condition, storm/flood damage, resale and the repair enabling tool (`tools/registry/infrastructure.ts:475-500`); `get_storage_status` publishes occupancy and prep freshness (`observability.ts:237-389`); `build_structure` returns `INSUFFICIENT_CASH` with `borrow_operating_line` (`structures.ts:477-485`) (source-verified).
- **Settled and durable.** `applyStructureConditionWrite` stamps `fullResaleValueCents` so NAV and sale share one basis (`machinery.ts:540-552`); `scoreFarmRun` counts structures and infrastructure assets (`scoring.ts:790-797`). Snapshot/run-store re-assert invariants on load (`persistence/snapshot-storage.ts:354`) (source-verified).
- **Repeatable and economical.** A second bin build is blocked by `DUPLICATE_STRUCTURE`; the persona's storage year must reuse the opening bin (source-verified). Economic viability not probed.

## Gap

**GB-SILO-SEAM (High).** The opening includes a `silo` infrastructure asset but no silo storage structure. `store_grain` requires `state.structures` with `capacityUnit === 'bu'` (`storage.ts:2499-2508`), so a caller passing `structureId: 'silo'` gets `VALIDATION_ERROR`. The silo's advertised storage/heating role cannot be exercised under its own identity. See [findings-and-fixes.md](findings-and-fixes.md).

Resolved since prior audit: the "duplicate/unpriced structure mint" concern is resolved by `DUPLICATE_STRUCTURE` and the engine-quoted `infrastructureRegistrationCostCents` (`infrastructure-service.ts:69-78`) — not re-reported as open.

Back to the [index](README.md).
