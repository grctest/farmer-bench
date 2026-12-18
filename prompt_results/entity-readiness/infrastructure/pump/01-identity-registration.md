# Stage 1: Identity, registration and discovery

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | four infrastructure tools registered once, provider-visible, generated closed schemas with required `assetId`/`kind` aliases |
| Reachable | PASS | `operations` domain, `M/A/E` phase; status tool `phase:'*'`; cash/field/cap bounds checked before posting |
| Executed | PASS | handler posts capital then calls `addInfrastructureAsset`; engine writer assigns due day and bounds |
| Effective | PASS | pump id unique, condition 100, due day 110, repair cost 15% of 100,000c, state derates applied on registration |
| Observable and recoverable | PASS | `get_infrastructure_status` returns the full persisted row with `waterServiceAvailable` for pump and next enabling tool |
| Settled and durable | PASS | one capital ledger entry; invariant hub validates the asset |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action + schema:** `register_infrastructure_asset` (`domain:'operations'`, `action:'register_infrastructure'`, `phase:'M/A/E'`) and `get_infrastructure_status` (`phase:'*'`) in `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` (lines 131–257, 415–470). Generated closed schema via `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (lines 844–905) with `REQUIRED_TOOL_ARGS.register_infrastructure_asset = [['assetId','asset_id'],['kind']]` (line 583); aliases resolved by `normalizeToolArgKeys`/`aliasExpandedSchema`. Caller-supplied `conditionPct`, `dueDay`, `repairCostCents` are echoed in `ignoredArgs` (lines 238–246).
- **Registration / availability predicate:** `providerVisibleTools`/`isAgentAdmitted` (registry.ts#962–970), `availableToolsForState` (registry.ts#1054–1088); no per-asset opening-state lock beyond cash/field/cap.
- **Handler:** `register_infrastructure_asset.invoke` validates kind against `INFRASTRUCTURE_ASSET_KINDS`, field existence, `MAX_INFRASTRUCTURE_ASSETS` cap and `state.finance.cashCents >= costCents`, posts one `structures`/`cash` ledger entry, then calls `addInfrastructureAsset`.
- **Engine mutation:** `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset` (lines 729–781) — rejects duplicate id, unknown kind/field, cap, invalid repair cost; assigns `dueDay: input.dueDay ?? infrastructureDueDay(input.kind)`, `conditionPct: condition(...)`, `registeredYearIndex: state.clock.yearIndex`, then `applyInfrastructureServiceDerates`. `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay` (lines 58–60) maps `pump → 110`; `#infrastructureRegistrationCostCents` (lines 69–78) returns 100,000c for pump. The handler passes `dueDay: infrastructureDueDay(assetKind)` explicitly, so a caller cannot forge a longer due day.
- **Scheduler/Night caller:** none required for identity; the asset becomes a durable persisted row consumed by later Night/tool paths.
- **Persisted state and invariants:** `InfrastructureAssetState`/`InfrastructureState` (infrastructure-assets.ts#183–221); `assertInfrastructureState` (lines 3021–3090) bounds ≤100 assets, unique non-blank id, known kind, valid field, condition 0–100, due day 1–365, non-negative whole-cent repair cost; called from `src/farmbench/engine/state/invariants.ts#233`.
- **Observation/alert:** `get_infrastructure_status` returns `...asset` plus `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable` and `waterServiceAvailable` for pump (infrastructure.ts#427–467).
- **Ledger/NAV settlement:** one capital posting; NAV basis later priced by `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents`.
- **Exact source symbols:** `INFRASTRUCTURE_ASSET_KINDS`, `addInfrastructureAsset`, `infrastructureDueDay`, `infrastructureRegistrationCostCents`, `assertInfrastructureState`, `infrastructureToolEntries`, `REQUIRED_TOOL_ARGS`.
- **Evidence class:** source-verified.

## Entity-specific checks

- `INFRASTRUCTURE_ASSET_KINDS` includes `pump` (infrastructure-assets.ts#173).
- `infrastructureDueDay('pump') === 110` (infrastructure-service.ts#52); registration records `conditionPct: 100` (infrastructure.ts#225), so cash debited and NAV credited on the same 100,000c basis.
- Asset id is caller-supplied or generated `${kind}-${day}`; duplicates rejected. No caller-controlled due day, condition or repair cost.

## Findings

- No stage-specific finding. See pack-level findings in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

- Re-verified against current source: registration records `conditionPct: 100`; due day is engine-derived and caller overrides are echoed in `ignoredArgs`; the asset is uniquely identified and bounded. No historical finding remains open at this stage.

Back to the [pack index](../README.md).
