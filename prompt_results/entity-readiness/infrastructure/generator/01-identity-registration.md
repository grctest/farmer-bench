# 1. Identity, registration and discovery

## Scope

`generator` is an infrastructure asset kind (backup power with an auto-transfer seam). Verify the
kind is registered, the inventory assigns the 100-day due date and published registration cost,
the state invariant bounds it, the asset id is unique, no caller can forge a longer due day, and
`get_infrastructure_status` / `get_power_status` expose its condition, due day and fuel.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Kind registered | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` (includes `'generator'`) | pass | source-verified |
| Due day = 100 | `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay` → `INSPECTION_DUE_DAY.generator = 100` | pass | source-verified |
| Published registration basis | `src/farmbench/engine/infrastructure-service.ts#infrastructureRegistrationCostCents` → 100,000c default for `generator` | pass | source-verified |
| Registration assigns due day | `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` → `dueDay: input.dueDay ?? infrastructureDueDay(input.kind)` | pass | source-verified |
| Caller cannot forge due day | `src/farmbench/tools/registry/infrastructure.ts` `register_infrastructure_asset` passes `dueDay: infrastructureDueDay(assetKind)` and echoes supplied `dueDay` in `ignoredArgs` | pass | source-verified |
| Unique asset id | `addInfrastructureAsset` throws on duplicate id; tool catches and returns `VALIDATION_ERROR` before committing the funded state | pass | source-verified |
| Inventory bound ≤ 100 | `src/farmbench/engine/infrastructure-assets.ts#MAX_INFRASTRUCTURE_ASSETS = 100`, enforced in tool and `addInfrastructureAsset` | pass | source-verified |
| Condition bound 0–100 / due day 1–365 | `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState` (via `condition()` and due-day check) | pass | source-verified |
| Condition / due / failed / repair readout | `src/farmbench/tools/registry/infrastructure.ts` `get_infrastructure_status` maps every asset with `conditionPct`, `dueDay`, `overdueDays`, `daysUntilDue`, `failed`, `repairCostCents`, `serviceFactor`, `serviceAvailable`, `enablingTool` | pass | source-verified |
| Fuel / capacity readout | `src/farmbench/tools/registry/operations.ts` `get_power_status` returns `generatorKw`, `generatorFuelL`, `autoTransfer`, `lowReserveAlert`, `available` | pass | source-verified |
| Generator installs capacity/fuel | `src/farmbench/tools/registry/infrastructure.ts` calls `installGenerator(..., GENERATOR_REGISTRATION_KW=20, GENERATOR_REGISTRATION_FUEL_L=100, {grantAutoTransfer:false})` | pass | source-verified |

## End-to-end trace

- **Public tool/action:** `register_infrastructure_asset` (`domain: operations`, `action: register_infrastructure`, `phase: M/A/E`).
  Tool schema is the generated closed fallback from `src/farmbench/tools/input-schema-fallbacks.json` and
  `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; it admits `assetId`/`asset_id`,
  `kind`, `fieldId`/`field_id`, plus the ignored `conditionPct`/`dueDay`/`repairCostCents`.
- **Availability predicate:** infrastructure tools have no state availability gate; they are always
  in `TOOL_REGISTRY` and provider-visible. `register_infrastructure_asset` is phase M/A/E.
- **Handler:** `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`,
  entry at order 59.91. Validates kind, field existence, cash, cap; posts one ledger entry; then
  `addInfrastructureAsset`; then `installGenerator` for `generator`.
- **Engine mutation:** `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` appends
  `InfrastructureAssetState {id, kind:'generator', conditionPct:100, dueDay:100, repairCostCents:
  max(1, round(cost*0.15)), registeredYearIndex}`. `src/farmbench/engine/power-system.ts#installGenerator`
  adds 20 kW and 100 L to `extendedSystems.power`, with `autoTransfer:false`.
- **Scheduler/Night caller:** no Night caller is needed for registration. The asset is consumed by
  `advanceInfrastructureNight` and the power seam thereafter.
- **Persisted state and invariants:** `extendedSystems.infrastructure.assets[]` and
  `extendedSystems.power`; `assertInfrastructureState` runs in
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (hub domain `infrastructure`).
  The dispatcher validates the resulting state on every tool call.
- **Observation / alert:** `get_infrastructure_status`; `projectAssetWatch` maps generator to watch
  kind `power` (`ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND.generator = 'power'`); `get_power_status`
  reports power state.
- **Ledger / NAV settlement:** one capital debit to `structures` and credit to `cash` for 100,000c;
  `infrastructureAssetNavValueCents` prices the asset from the published basis × condition, minus
  `repairCostCents` when failed.
- **Repeatability:** registration is idempotence-by-refusal (duplicate id / duplicate day-generated id
  rejected); due day is recomputed from kind, never persisted from caller input.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass — one registry entry, provider-visible, closed fallback schema admits handler aliases |
| Reachable | pass — opening cash 10,000,000c covers 100,000c |
| Executed | pass — real handler mutates inventory + power seam |
| Effective | pass — 20 kW / 100 L installed, NAV basis created |
| Observable/recoverable | pass (with caveat F-GEN-09) |
| Settled/durable | pass — single ledger posting and inventory persists |
| Repeatable/economical | pass for registration; economic value not verified |

## Status

**Fully functional** for registration and discovery, with the low-severity prerequisite
disclosure finding F-GEN-09.

**Evidence class:** `source-verified`. **Runtime probe:** none.
