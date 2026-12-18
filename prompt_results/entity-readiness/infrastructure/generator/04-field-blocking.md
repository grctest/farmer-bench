# Stage 4: Field blocking and work gating

**Stage verdict: Fully functional (with a documented scope boundary)** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `infrastructureBlocksField`, `failedInfrastructureKinds`, `infrastructureFieldGate` are exported engine helpers |
| Reachable | PASS | called by `scheduler/index.ts`, `housing.ts`, `field-work-irrigation-gates.ts` |
| Executed | PASS | drainage failure pauses work orders with a specific code; generator failure is consumed by the power gate |
| Effective | PASS (service scope) | failed generator drives `generatorInfrastructureFactor → 0`, disabling `powerAvailable` for powered automation/security |
| Observable and recoverable | PASS | `FIELD_BLOCKED_BY_<kind>` / `POWER_UNAVAILABLE` codes name ids/kinds and enabling tools; repair clears them |
| Settled and durable | PASS | pause reason persisted on the work order; power state persisted in `extendedSystems.power` |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace (source-verified)

- **Public tool / action.** `get_infrastructure_status` (order 59.94, `phase: '*'`) returns `blockingCode`/`failedAssetIds`/`failedKinds`/`scope`/`enablingTool` when a field gate is blocked (infrastructure.ts:453–466); `get_power_status` (order 80, `phase: '*'`) returns `available: powerAvailable(state)`.
- **Registration / availability predicate.** Engine helpers have no tool registration; they are reached from the scheduler's night/phase pass and from tool handlers.
- **Handler / engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` (1247–1257) blocks only `DRAINAGE_ASSET_KINDS = ['ditch','culvert','lane','field_entrance']` (`infrastructure-service.ts:164–169`) with matching/unscoped `fieldId`. `#failedInfrastructureKinds` (1234–1245) returns failed kinds scoped to a field. `src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate` (302–327) builds the specific `FIELD_BLOCKED_BY_<kind>` code, ids, scope and `repair_infrastructure_asset` hint.
- **Scheduler/Night caller.** `src/farmbench/engine/scheduler/index.ts:964–999` pauses a work order when `infrastructureBlocksField` is true, with reason listing failed kinds/ids and `enablingTool: repair_infrastructure_asset` plus `resume_work_order`; other call sites at 1250, 1812, 1890. `src/farmbench/tools/registry/field-work-irrigation-gates.ts:40–59` checks `failedInfrastructureKinds` for `well`/`pump` only and returns `IRRIGATION_ASSET_FAILED`. `src/farmbench/tools/registry/housing.ts:589` checks failed fence/gate kinds for pasture.
- **Generator-specific gate (the operative one).** `src/farmbench/engine/power-system.ts#generatorInfrastructureFactor` (125–136) returns 0 when any `generator` asset is failed or `conditionPct <= 20`; `#generatorUsable` (137–157) and `#powerAvailable` (233–242) consume it. `automation.ts:574/635/768/820` and `farm-security.ts:218/467/502` consume `powerAvailable`, so a failed generator stops powered automation and disables powered security controls. `automation-assets.ts#pausedAutomationAssetsForState` (300–314) publishes exactly which assets are paused.
- **Persisted state and invariants.** Work-order pause reason/status persisted; `field.infrastructureServiceFactor` is rewritten by `applyInfrastructureServiceDerates` (GN-02: no live reader); power state persisted and parity-checked by `assertPowerAvailabilityParity` (invariants-extra.ts:446–463) on opt-in runs.
- **Observation/alert.** `INFRASTRUCTURE_FAILED_GENERATOR` notice with ids/repair tool; `POWER_UNAVAILABLE` notice at automation.ts:775–782; asset-watch row `blocked` with `repair_infrastructure_asset` (`observe-views.ts:2598–2610`).
- **Ledger/NAV settlement.** Repair posts the recorded cash cost; blocked work simply does not accrue production. Power-unavailable automation emits no output.

## Entity-specific checks / scope boundary

- The prompt's stage-4 phrasing ("block work when a failed generator has a matching `fieldId` or no field scope") does **not** match the documented design. `lat.md/land-water.md#Drainage` states "barns, storage, pumps and generators gate their own services", and `infrastructure-service.ts#infrastructureFieldGate` explicitly documents that "unrelated failures such as a barn, pump or **generator** cannot block field work". A failed generator therefore does not pause field work; it disables powered services via `powerAvailable`. This is recorded as a **design-scope clarification, not a defect**.
- Rejection is specific (named ids/kinds/tool) and clears on repair: `repairInfrastructureAsset` sets `failed:false`; `applyInfrastructureServiceDerates` restores the factor; `powerAvailable` returns true again.
- The persisted `field.infrastructureServiceFactor` that includes the generator derate has no live settlement reader — recorded as **GN-02** (stage 6 / findings-and-fixes).

## Findings

- GN-02 (Medium) — cross-cutting dead derate write; see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
