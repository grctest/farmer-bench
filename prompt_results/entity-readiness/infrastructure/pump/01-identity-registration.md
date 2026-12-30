# 1. Identity, registration and discovery

## Scope

The asset kind is `pump` (a water pump serving irrigation and stock water).
Verify `INFRASTRUCTURE_ASSET_KINDS` includes `pump`, `addInfrastructureAsset`
assigns `dueDay = input.dueDay ?? infrastructureDueDay(kind)` = 110 days and
`infrastructureRegistrationCostCents` at the published basis,
`assertInfrastructureState` bounds it (1–365 day, 0–100 condition, ≤100
assets), and `get_infrastructure_status` exposes its condition, due day and
water service. Check the asset id is unique and no caller can forge a longer
due day.

## Verdict

**Functional (with a low-severity id-collision caveat).** `pump` is one of the
13 published infrastructure kinds with a 110-day due day and a published
100,000c registration cost. Registration is available at every interactive
phase with no state prerequisite, rejects unknown fields/duplicate ids/full
inventories without moving cash, and stamps `conditionPct: 100`. Callers cannot
set `dueDay`, `conditionPct` or `repairCostCents`: the handler derives all
three and echoes the ignored keys. `get_infrastructure_status` and the
observation project the asset, including `waterServiceAvailable`.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Kind published | pass | source-verified | `INFRASTRUCTURE_ASSET_KINDS` includes `'pump'` (`infrastructure-assets.ts` 169–184, pump at 180) |
| Due day | pass | source-verified | `INSPECTION_DUE_DAY.pump = 110` (`infrastructure-service.ts` 41–55); `infrastructureDueDay` returns it (58–60) |
| Registration basis | pass | source-verified | `infrastructureRegistrationCostCents('pump')` falls through to `return 100_000` (`infrastructure-service.ts` 69–78) |
| Add guard & uniqueness | pass | source-verified | `addInfrastructureAsset` (`infrastructure-assets.ts` 882–941) rejects unknown kind, duplicate id, `>100` assets, unknown field, negative repair cost; sets `registeredYearIndex` |
| Invariant bounds | pass | source-verified | `assertInfrastructureState` (`infrastructure-assets.ts` 3230–3377): `dueDay` 1–365, `condition()` 0–100, ≤`MAX_INFRASTRUCTURE_ASSETS` = 100, unique ids, known kind/field, failure-date pairing |
| Due-day forgery blocked | pass | source-verified | `register_infrastructure_asset` passes `dueDay: infrastructureDueDay(assetKind)` and echoes caller `dueDay` in `ignoredArgs` (`registry/infrastructure.ts` 144–270); `addInfrastructureAsset` only falls back to the kind default (922) |
| Registration state | pass | source-verified | handler registers `conditionPct: 100`, `repairCostCents = round(costCents × 0.15) = 15,000c`; no shadow registration |
| Cash guard / rollback | pass | source-verified | `INSUFFICIENT_CASH` with `borrow_operating_line`; ledger write and `addInfrastructureAsset` are inside one `try` so any throw returns the original state (no cash moved) |
| Status exposure | pass | source-verified | `get_infrastructure_status` (order 59.94, phase `*`) spreads the asset and adds `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, and `waterServiceAvailable` for pump/well (`registry/infrastructure.ts` 446–501) |
| Duplicate registry entry | pass | source-verified | one `register_infrastructure_asset` / `inspect_infrastructure_asset` / `repair_infrastructure_asset` / `get_infrastructure_status` entry; all provider-visible, none placeholder |
| Default-id collision | minor friction | source-verified | default `id` is `${kind}-${day}`; a second pump registration on the same day throws in `addInfrastructureAsset` and surfaces as `VALIDATION_ERROR` (cash rolled back). See PUMP-12 |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `register_infrastructure_asset` (`action: 'register_infrastructure'`, domain `operations`, phase `M/A/E`, order 59.91); `get_infrastructure_status` (`phase: '*'`, order 59.94) | source-verified |
| Exact schema | register: generated from `TOOL_ARG_KEYS_BY_NAME.register_infrastructure_asset = ['assetId','asset_id','kind']` plus common keys (admits `assetId`/`asset_id`, `kind`, `fieldId`/`field_id`); no hand-written schema. `REQUIRED_TOOL_ARGS` carries `[['assetId','asset_id'], ['kind']]`. Snake aliases mirror to camelCase through `TOOL_ARG_ALIASES` (`registry-types.ts` 292–363). Status: read-only identity/fallback schema | source-verified |
| Availability predicate | phase `M/A/E` (register/inspect/repair), `*` (status); no `available`, no `prerequisite`; `availableToolsForState` admits both unconditionally | source-verified |
| Dispatcher | `invokeToolCore` → `normalizeToolArgKeys` → `validateToolArgs`; `register_infrastructure_asset` is not in `EXTERNAL_LABOR_GATED_TOOLS`; night mutations rejected `PHASE_NOT_ALLOWED` | source-verified |
| Handler | `registry/infrastructure.ts` 144–270: validates kind/field/cap/cash, posts `structures` debit / `cash` credit, calls `addInfrastructureAsset`; a `generator` also installs the power seam | source-verified |
| Engine mutation | `addInfrastructureAsset` (`infrastructure-assets.ts` 882–941) appends the asset then runs `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | no tick caller for registration; `advanceInfrastructureNight` (called from `runNightAutomations`, `automation.ts` 574) reads the persisted asset | source-verified |
| Persisted state & invariants | `extendedSystems.infrastructure.assets[i]` with `id`, `kind`, `fieldId?`, `conditionPct`, `dueDay`, `repairCostCents`, `registeredYearIndex`; checked by `assertInfrastructureState` inside `assertStateInvariants` (`state/invariants.ts` 226) | source-verified |
| Observation/alert | `get_infrastructure_status`; `observation.infrastructure.assets` and `assetWatch` (`observe-views.ts` 4099, 3644) | source-verified |
| Ledger/NAV settlement | `structures` debit / `cash` credit 100,000c; NAV prices `registrationCostCents ?? infrastructureRegistrationCostCents(kind)` × condition/100 minus one `failed` write-down (`scoring-nav-helpers.ts#infrastructureAssetNavValueCents` 27–48; `scoring.ts` 877–886) | source-verified |
| Exact source symbols | `INFRASTRUCTURE_ASSET_KINDS`, `addInfrastructureAsset`, `assertInfrastructureState`, `infrastructureDueDay`, `infrastructureRegistrationCostCents`, `infrastructureAssetNavValueCents` | source-verified |

## Notes

- `registeredYearIndex` is stamped with the current `clock.yearIndex`, but the
  due day is a *calendar* day (110), not a registration-relative deadline. A
  pump registered after day 110 (e.g. day 200) therefore begins overdue and is
  failure-rolled at the next Night. See PUMP-01.
- There is no opening `pump` infrastructure asset in the standard opening
  (`OPENING_INFRASTRUCTURE` is only `grain_bin` + `silo`); the only opening
  water asset is the `water_system` **structure**, which is not linked to the
  inventory. See PUMP-03.

