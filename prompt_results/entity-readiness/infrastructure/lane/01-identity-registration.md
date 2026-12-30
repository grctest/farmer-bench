# 01 — Identity, registration and discovery

## Scope

Verify `lane` is one bounded, uniquely identified infrastructure asset with a 150-day inspection clock, a published registration cost, and a status read that exposes condition and due day.

## Evidence matrix

| Gate | Public tool / schema | Handler → engine | Persisted state + invariants | Observation | Ledger / NAV | Status | Evidence |
|---|---|---|---|---|---|---|---|
| Exposed | `register_infrastructure_asset` (generated schema; `asset_id`, `kind`, `fieldId`, …) | `infrastructureToolEntries`, order 59.91 | `extendedSystems.infrastructure.assets[]` | via `get_infrastructure_status` | — | **pass** | source-verified |
| Exposed (kind bound) | `INFRASTRUCTURE_ASSET_KINDS` contains `lane` | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` line 169 | — | — | — | **pass** | source-verified |
| Reachable | no `available`/`prerequisite` predicate; phase `M/A/E`; needs cash ≥ 100,000c and a valid `fieldId` | `register_infrastructure_asset` invoke | inventory cap `MAX_INFRASTRUCTURE_ASSETS = 100` | `INSUFFICIENT_CASH`, `UNKNOWN_FIELD`, `RECORD_CAP_EXCEEDED` with `enablingTool` | debit `structures`, credit `cash` via `postLedgerEntry` | **pass** | source-verified |
| Executed | `addInfrastructureAsset` | `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` line 882 | id uniqueness check; `registeredYearIndex = clock.yearIndex`; `conditionPct: 100`; `dueDay = infrastructureDueDay('lane') = 150` | status row | adds asset to `structures` NAV bucket | **pass** | source-verified |
| Effective (due day) | `dueDay: infrastructureDueDay(assetKind)` passed by registry; `conditionPct: 100`; `repairCostCents: max(1, round(cost×0.15)) = 15,000` | `infrastructure-service.ts#infrastructureDueDay` (150) | `assertInfrastructureState` bounds `dueDay` 1..365, condition 0..100, ≤100 assets, unique ids | — | — | **pass** | source-verified |
| Observable | `get_infrastructure_status` phase `*` | `src/farmbench/tools/registry/infrastructure.ts` line 446 | — | returns `id/kind/fieldId/conditionPct/dueDay/repairCostCents/failed/overdueDays/daysUntilDue/serviceFactor/serviceAvailable/enablingTool` | — | **pass** (due-day field present; `daysUntilDue` is not year-aware — LANE-06) | source-verified |
| Settled | registration cost debited once; `structures` gets the capital entry | `postLedgerEntry` in `register_infrastructure_asset` | `registrationCostCents` recorded so NAV basis matches the paid amount | — | NAV basis `infrastructureRegistrationCostCents('lane') = 100,000`; condition 100 carries full 100,000 | **pass** | source-verified |

## Trace

1. `TOOL_REGISTRY` → `infrastructureToolEntries` (order 59.91) exports `register_infrastructure_asset` with `phase: 'M/A/E'`, `domain: 'operations'`, `action: 'register_infrastructure'`.
2. `availableToolsForState` → `toolsForPhase` includes it in morning/afternoon/evening (`phase` string includes those codes); it has no `available`/`prerequisite` gate, so it is reachable whenever the phase allows.
3. `validateToolArgs` / alias expansion admit `asset_id` (normalized to `assetId` by `normalizeToolArgKeys`); unknown keys are rejected by the generated closed schema.
4. Handler computes `id = assetId || \`${kind}-${clock.day}\``; rejects a non-`InfrastructureAssetKind` with `VALIDATION_ERROR`, an unknown field with `UNKNOWN_FIELD`, a full inventory with `RECORD_CAP_EXCEEDED`, insufficient cash with `INSUFFICIENT_CASH`.
5. It posts `structures` debit / `cash` credit, then calls `addInfrastructureAsset` with `conditionPct: 100`, `dueDay: infrastructureDueDay(assetKind)` (caller `conditionPct`/`dueDay`/`repairCostCents` are ignored and echoed in `ignoredArgs`), `repairCostCents = round(cost × 0.15)`.
6. `addInfrastructureAsset` re-validates kind, duplicate id, cap, field existence, and stamp `registeredYearIndex`; it returns `applyInfrastructureServiceDerates`.
7. `assertInfrastructureState` runs from `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts` line 226) after every tick.

## Key source symbols

- `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`, `#MAX_INFRASTRUCTURE_ASSETS`, `#addInfrastructureAsset`, `#assertInfrastructureState`
- `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay`, `#infrastructureRegistrationCostCents`
- `src/farmbench/tools/registry/infrastructure.ts` (`register_infrastructure_asset`, `get_infrastructure_status`)

## Verdict

- **Fully functional** for identity/registration/discovery at the source level, with two Low caveats: the exported register schema is the oversized generated vocabulary (LANE-13) and the status `daysUntilDue` is not year-aware (LANE-06).
- Evidence class: `source-verified`; `runtime-probed`: none.
