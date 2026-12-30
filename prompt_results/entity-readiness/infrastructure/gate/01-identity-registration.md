# 1. Identity, registration and discovery

## Scope

The asset kind is `gate` (a controllable entry point). Verify
`INFRASTRUCTURE_ASSET_KINDS` includes `gate`, `addInfrastructureAsset` assigns
`dueDay = input.dueDay ?? infrastructureDueDay(kind)` = 140 days and
`infrastructureRegistrationCostCents` at the published basis,
`assertInfrastructureState` bounds it (1–365 day, 0–100 condition, ≤100
assets), and `get_infrastructure_status` exposes its condition and due day.
Check the asset id is unique and no caller can forge a longer due day.

## Verdict

**Functional.** `gate` is one of the 13 published infrastructure kinds with a
140-day due day and a published 100,000c registration basis. Registration is
available in the interactive phases with no state or domain prerequisite,
rejects unknown kinds/fields, duplicate ids and a full inventory without
moving cash, and stamps `conditionPct: 100`. Callers cannot set `dueDay`,
`conditionPct` or `repairCostCents` — the handler derives them and echoes the
supplied keys in `ignoredArgs`. `get_infrastructure_status` and the observation
project the asset.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Kind published | pass | source-verified | `INFRASTRUCTURE_ASSET_KINDS` includes `'gate'` (`infrastructure-assets.ts` 169–183) |
| Due day | pass | source-verified | `INSPECTION_DUE_DAY.gate = 140` (`infrastructure-service.ts` 43–56); `infrastructureDueDay` (58–60) |
| Registration basis | pass | source-verified | `infrastructureRegistrationCostCents('gate')` returns 100,000c (`infrastructure-service.ts` 69–80) |
| Add guard and uniqueness | pass | source-verified | `addInfrastructureAsset` (`infrastructure-assets.ts` 882–941) rejects unknown kind, duplicate id, `>100` assets, unknown field, negative/unsafe repair cost; stamps `registeredYearIndex` |
| Invariant bounds | pass | source-verified | `assertInfrastructureState` (`infrastructure-assets.ts` 3230–3377): `dueDay` 1–365, `condition()` 0–100, `≤ MAX_INFRASTRUCTURE_ASSETS` 100, unique ids, known kind/field, failure-date pairing |
| Due-day forgery blocked | pass | source-verified | `register_infrastructure_asset` passes `dueDay: infrastructureDueDay(assetKind)` and echoes caller `dueDay` in `ignoredArgs` (`registry/infrastructure.ts` 144–270); `addInfrastructureAsset` uses `input.dueDay ?? infrastructureDueDay(kind)` |
| Registration state | pass | source-verified | handler registers `conditionPct: 100`, `repairCostCents = round(costCents × 0.15) = 15,000c`, `dueDay: 140` |
| Cash guard / rollback | pass | source-verified | `INSUFFICIENT_CASH` names `borrow_operating_line`; ledger write + `addInfrastructureAsset` are inside one `try` that returns the original state on throw |
| Status exposure | pass | source-verified | `get_infrastructure_status` (order 59.94, phase `*`) spreads the asset and adds `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable` (`registry/infrastructure.ts` 446–501) |
| Duplicate registry entry | pass | source-verified | one entry each for register / inspect / repair / status / dispose; all provider-visible, none placeholder, no alias |
| Caller `registrationCostCents` forged | pass | source-verified | the handler never reads a caller cost; the asset's `registrationCostCents` is omitted and NAV falls back to `infrastructureRegistrationCostCents('gate')` = 100,000c — the same amount debited |
| Opening state | note | source-verified | `buildStartingState` seeds only `grain_bin` and `silo` (`scenario.ts` 172–178), so a gate must be registered by the agent; no opening penalty for having none (GATE-02) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `register_infrastructure_asset` (`action: 'register_infrastructure'`, domain `operations`, phase `M/A/E`, order 59.91); `get_infrastructure_status` (phase `*`, order 59.94) | source-verified |
| Exact schema | register: no hand-written schema; generated from `TOOL_ARG_KEYS_BY_NAME.register_infrastructure_asset = [['assetId','asset_id'], ['kind']]` + common keys (admits `assetId`/`asset_id`, `kind`, `fieldId`/`field_id`); required keys `assetId`/`asset_id` + `kind` (`registry.ts` 598); status: read tool narrowed to identity keys | source-verified |
| Availability predicate | phase `M/A/E` for register/inspect/repair, `*` for status; no `available`, no `prerequisite`; `availableToolsForState` admits them unconditionally | source-verified |
| Dispatcher | `invokeToolCore` → `normalizeToolArgKeys` → `validateToolArgs` (Ajv schema + ignored-argument policy) → handler; night mutations rejected with `PHASE_NOT_ALLOWED` | source-verified |
| Handler | `registry/infrastructure.ts` 144–270: validates kind, optional field, inventory cap, cash; posts a balanced `structures` debit / `cash` credit; calls `addInfrastructureAsset` | source-verified |
| Engine mutation | `addInfrastructureAsset` (`infrastructure-assets.ts` 882–941) appends the asset and re-runs `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | no tick caller for registration; `advanceInfrastructureNight` via `runNightAutomations` (`automation.ts` 574) reads the persisted asset each Night | source-verified |
| Persisted state & invariants | `extendedSystems.infrastructure.assets[i]` with `id`, `kind`, `fieldId?`, `conditionPct`, `dueDay`, `repairCostCents`, `registeredYearIndex`; checked by `assertInfrastructureState` inside `assertStateInvariants` (`state/invariants.ts:226`) | source-verified |
| Observation/alert | `get_infrastructure_status`; `observation.infrastructure.assets` and `assetWatch` (`observe-views.ts` 3644–3740, 4099–4116) | source-verified |
| Ledger/NAV settlement | `structures` debit / `cash` credit 100,000c; NAV prices the asset inside the `structures` bucket at `infrastructureRegistrationCostCents('gate') × condition/100` minus a single `failed` repair-cost write-down (`scoring-nav-helpers.ts#infrastructureAssetNavValueCents` 27–48; `scoring.ts` 877–886) | source-verified |
| Exact source symbols | `INFRASTRUCTURE_ASSET_KINDS`, `addInfrastructureAsset`, `assertInfrastructureState`, `infrastructureDueDay`, `infrastructureRegistrationCostCents`, `infrastructureAssetNavValueCents` | source-verified |

## Notes

- There is no opening `gate` infrastructure asset; the opening infrastructure
  inventory is only `grain_bin` and `silo`. A gate is therefore always an
  agent-registered 100,000c purchase.
- `registrationCostCents` is optional on the persisted asset and is not stamped
  by the registration handler; the NAV fallback equals the amount debited
  (100,000c for gate), so cash/NAV reconcile.
- The default id is `${kind}-${day}`; a second gate registration on the same
  day throws inside `addInfrastructureAsset` and is returned as
  `VALIDATION_ERROR` with the cash rolled back (minor friction, no finding).

