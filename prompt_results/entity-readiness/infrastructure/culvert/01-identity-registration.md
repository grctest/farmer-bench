# 1. Identity, registration and discovery

## Scope

The asset kind is `culvert` (a water-crossing asset under a lane). Verify
`INFRASTRUCTURE_ASSET_KINDS` includes `culvert`, `addInfrastructureAsset`
assigns `dueDay = input.dueDay ?? infrastructureDueDay(kind)` = 120 days and
`infrastructureRegistrationCostCents` at the published basis,
`assertInfrastructureState` bounds it (1–365 day, 0–100 condition, ≤100 assets),
and `get_infrastructure_status` exposes its condition and due day. Check the
asset id is unique and no caller can forge a longer due day.

## Verdict

**Partially functional (registration and discovery pass; the countdown derived
from the due day is wrong).** Registration, uniqueness, bounds and the status
read all resolve and are live. The due-day clock is internally inconsistent
after a year boundary (CULVERT-01) and `get_infrastructure_status.daysUntilDue`
is not year-aware (CULVERT-07).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Kind listed | pass | source-verified | `INFRASTRUCTURE_ASSET_KINDS` includes `'culvert'` (`infrastructure-assets.ts` 169–184, entry at 171) |
| Due day | pass | source-verified | `infrastructureDueDay('culvert')` returns `INSPECTION_DUE_DAY.culvert = 120` (`infrastructure-service.ts` 38–59, entry at 43) |
| Registration basis | pass | source-verified | `infrastructureRegistrationCostCents('culvert')` = 100,000c (fallback branch, `infrastructure-service.ts` 69–80) |
| Tool writes 120 / 100% / 15,000c | pass | source-verified | `register_infrastructure_asset` passes `conditionPct: 100`, `dueDay: infrastructureDueDay(assetKind)`, `repairCostCents: Math.max(1, round(cost × 0.15))` = 15,000c (`registry/infrastructure.ts` 232–241) |
| Caller cannot forge values | pass | source-verified | caller `conditionPct` / `dueDay` / `repairCostCents` are overwritten and reported in `ignoredArgs` (~244–255) |
| Unique id | pass | source-verified | duplicate id throws `RangeError` in `addInfrastructureAsset` (882–941), caught and returned as `VALIDATION_ERROR` with the original state (no cash post) |
| Inventory / field bounds | pass | source-verified | `MAX_INFRASTRUCTURE_ASSETS = 100` checked in tool before cash (~177–190) and in `addInfrastructureAsset` (~896–899); unknown `fieldId` → `UNKNOWN_FIELD` |
| State invariants | pass | source-verified | `assertInfrastructureState` (3230–3377): id non-blank/unique, kind known, field known, `condition()` 0–100, `dueDay` safe int 1–365, repair cost ≥ 0, inspection pair, failed date pair, ≤ 100 assets; registered in `state/invariants.ts` line 226 |
| Status read | pass | source-verified | `get_infrastructure_status` (446–500) spreads the asset (`conditionPct`, `dueDay`, `failed`, repairCostCents) and adds `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable` |
| Countdown correctness | **fail** | source-verified | `daysUntilDue: Math.max(0, asset.dueDay − state.clock.day)` is not year-aware (CULVERT-07); `infrastructureOverdueDays` is one year off after an inspection (CULVERT-01) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `register_infrastructure_asset` (`action: 'register_infrastructure'`, domain `operations`, phase `M/A/E`, order 59.91); read by `get_infrastructure_status` (`action: 'get_infrastructure'`, phase `*`, order 59.94) | source-verified |
| Exact schema | `register_infrastructure_asset` has no hand-written schema: generated closed schema from `TOOL_ARG_KEYS_BY_NAME` (`['assetId','asset_id','kind']` + common keys) + `withRequiredArgs` requiring `assetId`/`asset_id` + `kind`, `additionalProperties: false`; `get_infrastructure_status` has no declared schema (generated closed common key set) | source-verified |
| Availability predicate | `availableToolsForState` (registry.ts 1092+): `isAgentAdmitted` true (no `placeholder`), phase check; no `prerequisite`, no `available(state)` callback | source-verified |
| Dispatcher | `invokeTool` → `normalizeToolArgKeys` (mirrors `asset_id` → `assetId`) → `validateToolArgs` → handler | source-verified |
| Handler (register) | `tools/registry/infrastructure.ts` 144–269: validates kind, resolves id (`assetId` or `${kind}-${day}`), validates field, checks inventory cap, checks cash ≥ 100,000c, posts ledger `Debit structures / Credit cash`, calls `addInfrastructureAsset`, returns asset + `costCents` + `ignoredArgs` | source-verified |
| Engine mutation | `addInfrastructureAsset` (882–941) appends to `extendedSystems.infrastructure.assets` and runs `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | none for registration; `advanceInfrastructureNight` reads the resulting asset each Night (stage 03) | source-verified |
| Persisted state & invariants | `InfrastructureAssetState` in `state.extendedSystems.infrastructure.assets`; fields `id`, `kind`, `fieldId?`, `conditionPct`, `dueDay`, `repairCostCents`, `registeredYearIndex`; invariants checked by `assertInfrastructureState` on Night close / snapshots | source-verified |
| Observation/alert | `observation.infrastructure.assets` and `assetWatch` rows; `get_infrastructure_status`; `INFRASTRUCTURE_INSPECTION_DUE` notice after day 120 via Night (stage 03) | source-verified |
| Ledger/NAV | registration posts 100,000c out of cash to `structures`; `infrastructureAssetNavValueCents` prices 100,000c × condition/100 (minus `repairCostCents` when failed), included inside the `structures` NAV bucket | source-verified |
| Exact source symbols | `INFRASTRUCTURE_ASSET_KINDS`, `INFRASTRUCTURE_ASSET_STATE`, `MAX_INFRASTRUCTURE_ASSETS`, `addInfrastructureAsset`, `infrastructureDueDay`, `infrastructureRegistrationCostCents`, `assertInfrastructureState`, `get_infrastructure_status` | source-verified |

## Notes

- `addInfrastructureAsset` itself accepts a caller-supplied `dueDay` (no clamp
  to the kind's due day); only the public tool always passes
  `infrastructureDueDay(kind)`. The engine function is exported for tests and
  seeding, not exposed as a tool action, so no agent can forge a longer due day
  through the dispatcher.
- A newly registered culvert starts at `conditionPct: 100`, so the NAV basis is
  symmetric (registration cost 100,000c = condition-100 value). The committed
  test at `tests/unit/runner/remaining-tasks.test.ts` still expects `80`; see
  CULVERT-14.
