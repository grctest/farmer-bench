# 1. Identity, registration and discovery

## Scope

The asset kind is `field_entrance` (the gate point where a lane meets a field).
Verify `INFRASTRUCTURE_ASSET_KINDS` includes `field_entrance`,
`addInfrastructureAsset` assigns
`dueDay = input.dueDay ?? infrastructureDueDay(kind)` = 180 days and
`infrastructureRegistrationCostCents` at the published basis,
`assertInfrastructureState` bounds it (1–365 day, 0–100 condition, ≤100 assets),
and `get_infrastructure_status` exposes its condition and due day. Check the
asset id is unique and no caller can forge a longer due day.

## Verdict

**Partially functional.** The kind is registered once, exported, priced from a
single engine authority, bounded by the invariant gate, and discoverable through
`get_infrastructure_status` and the observation `assetWatch` row. The
due-day/countdown derived from it is not year-aware (FE-01, FE-09), and the
default registration id collides for two same-day registrations of the same kind
(FE-15).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Kind listed | pass | source-verified | `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts` 169–185); entry `'field_entrance'` at 173 |
| Due day | pass | source-verified | `INSPECTION_DUE_DAY.field_entrance = 180` and `infrastructureDueDay` (`infrastructure-service.ts` 38–59) |
| Registration basis | pass | source-verified | `infrastructureRegistrationCostCents('field_entrance')` falls through to the provisional `100_000`c branch (`infrastructure-service.ts` 69–80) |
| Tool writes 180 / 100% / 15,000c | pass | source-verified | `register_infrastructure_asset` passes `conditionPct: 100`, `dueDay: infrastructureDueDay(assetKind)`, `repairCostCents: Math.max(1, round(cost × 0.15))` = 15,000c (`tools/registry/infrastructure.ts` 143–269, call at ~232) |
| Caller cannot forge values | pass | source-verified | caller `conditionPct` / `dueDay` / `repairCostCents` are ignored, not read, and echoed in `ignoredArgs` (~244–255); `addInfrastructureAsset` would accept a `dueDay` only from engine callers, never from the dispatcher |
| Unique id | pass | source-verified | duplicate id throws `RangeError('duplicate infrastructure asset …')` in `addInfrastructureAsset` (894–896), caught and returned as `VALIDATION_ERROR` with the original state (no cash); the handler default id is `${kind}-${day}`, so two same-day registrations collide unless `assetId` is supplied (FE-15) |
| Inventory / field bounds | pass | source-verified | `MAX_INFRASTRUCTURE_ASSETS = 100` checked in the tool before cash (~177–190) and in `addInfrastructureAsset` (896–899); unknown `fieldId` → `UNKNOWN_FIELD` with `enablingTool: 'get_fields'` |
| State invariants | pass | source-verified | `assertInfrastructureState` (3230–3377): id non-blank/unique, kind known, field known, `condition()` 0–100, `dueDay` safe int 1–365, repair cost ≥ 0, inspection-date pair, failure-date pair, ≤ 100 assets; called from `state/invariants.ts` line 226 |
| Status read | pass | source-verified | `get_infrastructure_status` (446–500) spreads the asset (`conditionPct`, `dueDay`, `failed`, `repairCostCents`) and adds `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable` and the field-block gate |
| Observation discovery | pass | source-verified | `projectInfrastructureView` (`observe-views.ts` 4099–4116) and `projectAssetWatch` (`observe-views.ts` 3690–3760) both include the asset |
| Disposal path | pass | source-verified | `dispose_infrastructure_asset` (1239–1307) removes an unlinked asset with no cash; refuses a structure-linked asset with `PRECONDITION_FAILED` naming `sell_structure`; leaves a stale derate (FE-11) |
| Countdown correctness | **fail** | source-verified | `get_infrastructure_status.daysUntilDue` is not year-aware (FE-09); `infrastructureOverdueDays` is one year off after an inspection (FE-01) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `register_infrastructure_asset` (`action: 'register_infrastructure'`, domain `operations`, phase `M/A/E`, order 59.91); read by `get_infrastructure_status` (`action: 'get_infrastructure'`, phase `*`, order 59.94) | source-verified |
| Exact schema | `register_infrastructure_asset` has no hand-written schema: generated closed schema from `TOOL_ARG_KEYS_BY_NAME` (`['assetId','asset_id','kind']` + common keys incl. `fieldId`/`field_id`) with `additionalProperties: false`; published `docs/reference/tools/operations-3.json` shows `asset_id`, `kind`, `field_id` | source-verified |
| Availability predicate | `availableToolsForState` (`registry.ts` 1092+): phase `M/A/E`; no `prerequisite`; no `available(state)` callback; no placeholder | source-verified |
| Dispatcher | `invokeTool` → `normalizeToolArgKeys` (mirrors `asset_id` → `assetId`, `field_id` → `fieldId`) → `validateToolArgs` → handler; idempotent cache by name/args/callId | source-verified |
| Handler (register) | `tools/registry/infrastructure.ts` 143–269: validates kind against `INFRASTRUCTURE_ASSET_KINDS`, resolves id (`assetId` or `${kind}-${day}`), validates field, checks inventory cap, checks cash ≥ 100,000c, posts ledger `Debit structures / Credit cash`, calls `addInfrastructureAsset`, returns asset + `costCents` + `ignoredArgs` | source-verified |
| Engine mutation | `addInfrastructureAsset` (882–941) appends to `extendedSystems.infrastructure.assets`, stamps `registeredYearIndex`, runs `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | none for registration; `advanceInfrastructureNight` reads the resulting asset each Night (stage 03) | source-verified |
| Persisted state & invariants | `InfrastructureAssetState` in `state.extendedSystems.infrastructure.assets`; fields `id`, `kind`, `fieldId?`, `conditionPct`, `dueDay`, `repairCostCents`, `registeredYearIndex`; invariants checked by `assertInfrastructureState` | source-verified |
| Observation/alert | `observation.infrastructure.assets` and `assetWatch` row; `get_infrastructure_status`; `INFRASTRUCTURE_INSPECTION_DUE` notice after day 180 via Night (stage 03) | source-verified |
| Ledger/NAV | registration posts 100,000c out of cash to `structures`; `infrastructureAssetNavValueCents` prices 100,000c × condition/100 (minus `repairCostCents` when failed), inside the `structures` NAV bucket (stage 09) | source-verified |
| Exact source symbols | `INFRASTRUCTURE_ASSET_KINDS`, `InfrastructureAssetState`, `MAX_INFRASTRUCTURE_ASSETS`, `infrastructureDueDay`, `infrastructureRegistrationCostCents`, `addInfrastructureAsset`, `assertInfrastructureState`, `get_infrastructure_status` | source-verified |

## Notes

- `addInfrastructureAsset` itself accepts a caller-supplied `dueDay` (no clamp
  to the kind's due day). Only the public tool always passes
  `infrastructureDueDay(kind)`; the engine function is exported for tests and
  seeding and is not a tool action, so no agent can forge a longer due day
  through the dispatcher.
- Registration cost is 100,000c and repair cost is 15% = 15,000c; a newly
  registered entrance starts at `conditionPct: 100`. Because
  `registrationCostCents` is omitted on registration, NAV falls back to the same
  published 100,000c basis — no cash/NAV asymmetry for this flat-priced kind.
- No opening scenario in the catalog seeds a `field_entrance`; the asset only
  exists if an agent registers it or a test seeds it.

## Evidence class

`source-verified`. No runtime probe was run.
