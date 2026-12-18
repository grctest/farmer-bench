# Stage 1: Identity, registration and discovery

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

Persona: seed `gate-audit-140`, ruleset `standard`, opening `standard`, horizon 365 days. No dispatcher probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | one `register_infrastructure_asset` / `inspect_infrastructure_asset` / `repair_infrastructure_asset` / `get_infrastructure_status` entry each in `infrastructureToolEntries`; names frozen-unique in `TOOL_BY_NAME` |
| Reachable | PASS | `operations` domain, phase `M/A/E` (status `*`), no prerequisite; cash check and inventory cap enforced |
| Executed | PASS | handler posts one capital ledger pair then calls `addInfrastructureAsset` |
| Effective | PASS | condition 100, dueDay 140, repair basis 15,000c persisted; caller `conditionPct`/`dueDay`/`repairCostCents` ignored and echoed |
| Observable and recoverable | PASS | status tool publishes condition/due day/overdue/failed/enabling tool |
| Settled and durable | PASS | inventory bounded and uniqueness checked by `assertInfrastructureState` in the invariant hub |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / schema.** `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`: `register_infrastructure_asset` (order 59.91, domain `operations`, action `register_infrastructure`, phase `M/A/E`), `get_infrastructure_status` (59.94, phase `*`). Provider schema for the register action is closed (`fallbackArgKeysFor` + `COMMON_TOOL_ARG_KEYS`) and admits `kind`, `assetId`, `fieldId` plus the ignored keys `conditionPct`, `dueDay`, `repairCostCents` (`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`, `#fallbackArgKeysFor`; `src/farmbench/tools/registry.ts#canonicalizeProviderSchema`).
- **Availability.** `src/farmbench/tools/registry.ts#availableToolsForState` filters by `toolsForPhase`, `tool.available`, `tool.prerequisite` and `LIVESTOCK_ONLY_TOOLS`; the four infrastructure entries have no prerequisite or `available` predicate, so a correct agent can reach them in any interactive phase.
- **Handler.** Register: validates `kind` against `INFRASTRUCTURE_ASSET_KINDS`, rejects unknown `fieldId` with `UNKNOWN_FIELD`, checks `MAX_INFRASTRUCTURE_ASSETS`, checks cash against `infrastructureRegistrationCostCents('gate') = 100_000`, posts `structures` debit / `cash` credit, then calls `addInfrastructureAsset` with `conditionPct: 100`, `dueDay: infrastructureDueDay('gate')` and `repairCostCents: max(1, round(cost × 0.15)) = 15_000`. The ignored caller keys are echoed in `ignoredArgs` — a caller cannot forge a longer due day.
- **Engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` re-validates kind, duplicate id, cap, field existence, safe-integer non-negative repair cost, and `condition()` (0–100); it stamps `registeredYearIndex` so a never-inspected asset's overdue clock starts at registration. `src/farmbench/engine/infrastructure-service.ts#INSPECTION_DUE_DAY` maps `gate → 140` through `#infrastructureDueDay`; `#infrastructureRegistrationCostCents` quotes 100,000c for non-bin/silo/cooler kinds.
- **Persistence / invariants.** `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState` enforces unique non-blank ids, ≤100 assets (`MAX_INFRASTRUCTURE_ASSETS`), known kind, real field, condition 0–100, safe-integer due day 1–365, safe-integer non-negative repair cost and paired inspection/failure dates. It is called from `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 233), which runs on night close and snapshot reads.
- **Observation.** `src/farmbench/tools/registry/infrastructure.ts#get_infrastructure_status` projects every persisted asset with `dueDay`, `conditionPct`, `failed`, `repairCostCents`, `overdueDays`, `daysUntilDue`, `serviceFactor`, `serviceAvailable` and an `enablingTool`.
- **Ledger / NAV.** Registration debits `structures` 100,000c and credits `cash` 100,000c; `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` prices the same basis at condition 100 so cash and NAV move symmetrically (see stage 9).

## Entity-specific checks

- `gate` is present in `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts` line 168) — source-verified.
- `dueDay = input.dueDay ?? infrastructureDueDay(kind)` resolves to 140 for `gate` (tool passes the engine value, ignoring caller input) — source-verified.
- Unique id: the tool defaults `assetId` to `${kind}-${day}` but an explicit duplicate is rejected by both the handler path (`addInfrastructureAsset` throws → `VALIDATION_ERROR`) and the invariant — source-verified.
- Bounds and registration cost basis are published constants, not caller inputs — source-verified.

## Findings

- No stage-specific finding. Back to the [pack index](README.md).
