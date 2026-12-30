# 1. Identity, registration and discovery

## Scope

`ditch` (drainage conveyance) must be a bounded, uniquely identified, registerable
infrastructure asset with a 90-day annual due day, an engine-owned price and
condition, and a discoverable status read. No caller may forge a longer due day
or an id that collides.

## Verdict

**Passes** the identity/registration doors, with one alias defect
([DITCH-08](findings-and-fixes.md)) and the economic observation
([DITCH-05](findings-and-fixes.md)).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed — one registry entry | pass | source-verified | `tools/registry.ts` `TOOL_REGISTRY` (spread of `infrastructureToolEntries` at line 181); `TOOL_BY_NAME` throws on duplicates |
| Kind `ditch` registered | pass | source-verified | `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` (169–185) contains `'ditch'` |
| Due day 90 | pass | source-verified | `engine/infrastructure-service.ts#infrastructureDueDay` (`INSPECTION_DUE_DAY.ditch = 90`, lines 43–56) |
| Registration price owned by engine | pass | source-verified | `infrastructureRegistrationCostCents` (66–77): 100,000c for `ditch` (non-bin/silo/cooler branch); handler calls it, caller price not read |
| Caller cannot forge `dueDay` / `conditionPct` / `repairCostCents` | pass | source-verified | handler (`tools/registry/infrastructure.ts` 144–269) passes `conditionPct: 100`, `dueDay: infrastructureDueDay(assetKind)`, `repairCostCents = round(cost × 0.15)`; names echoed in `ignoredArgs` |
| Unique id | pass | source-verified | `addInfrastructureAsset` throws `duplicate infrastructure asset <id>`; handler catches and returns `state` unchanged (no cash posted because ledger is discarded) |
| Bounds | pass | source-verified | `assertInfrastructureState` (3230–3300): `dueDay` safe int 1–365, `condition()` 0–100, ≤100 assets, unique ids, field refs exist, paired inspection dates, failed date pair |
| Inventory cap | pass | source-verified | handler pre-check `RECORD_CAP_EXCEEDED`; `MAX_INFRASTRUCTURE_ASSETS = 100` (293) |
| `get_infrastructure_status` exposes condition/due day | pass | source-verified | handler at 446–500 spreads the asset (`conditionPct`, `dueDay`) plus `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable` |
| Provider-visible | pass | source-verified | `providerVisibleTools()` filters `placeholder !== true && agentSafe !== false`; no placeholder flag on these entries |
| Phase | pass | source-verified | register/inspect/repair/dispose/protect `phase: 'M/A/E'`; status/get_drainage `phase: '*'` |
| Domain | pass | source-verified | `domain: 'operations'`; `'operations'` is not a `prerequisite` domain and `availableToolsForState` admits it in the opening state |
| Exported schema parity | partial | source-verified | generated schema (no declared `inputSchema`) requires `[assetId|asset_id]` and `[kind]`; both spellings are emitted, but `asset_id` is not in `TOOL_ARG_ALIASES` — DITCH-08 |
| No shadow registration | pass | source-verified | one definition of `register_infrastructure_asset` in the tree |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `register_infrastructure_asset`; `action: 'register_infrastructure'`; `domain: 'operations'`; `phase: 'M/A/E'`; order 59.91 | source-verified |
| Exact schema | no hand-written `inputSchema`; `inputSchemaGenerated: true`; built from `fallbackArgKeysFor` (open union) via `fallbackInputSchema` + `withRequiredArgs` (`tools/registry.ts` 449–520, 776–830); required `allOf` alternatives `[{assetId}|{asset_id}]` and `[{kind}]`; canonical provider keys keep snake where an alias exists (`field_id`) but keep both `assetId` and `asset_id` because no alias is registered | source-verified |
| Availability predicate | `availableToolsForState` phase filter (M/A/E) + `isAgentAdmitted`; no `prerequisite`; no `available` gate; `runConfig` independent | source-verified |
| Dispatcher validation | `normalizeToolArgKeys` mirrors known snake→camel aliases; `validateToolArgs` uses the generated `validationInputSchema` (domain-wide migration schema + `allOf` required) and the ignored-argument policy; unknown/invalid args are rejected before handler; `dry_run` rejected | source-verified |
| Handler | `tools/registry/infrastructure.ts#infrastructureToolEntries` entry 59.91 (lines 144–269): validate kind → resolve `fieldId` against `state.fields` (`UNKNOWN_FIELD`) → cap check (`RECORD_CAP_EXCEEDED`) → cash check (`INSUFFICIENT_CASH`, enabling tool `borrow_operating_line`) → `postLedgerEntry` → `addInfrastructureAsset` | source-verified |
| Engine mutation | `engine/infrastructure-assets.ts#addInfrastructureAsset` (882–934): appends `{id, kind, fieldId?, conditionPct, dueDay, repairCostCents, registrationCostCents?, registeredYearIndex, ...}` then calls `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | n/a for registration (synchronous); downstream Night pass reads the asset via `advanceInfrastructureNight` | source-verified |
| Persisted state & invariants | `extendedSystems.infrastructure.assets`; `assertStateInvariants` → `STATE_INVARIANT_DOMAINS` entry `{domain:'infrastructure', check: assertInfrastructureState}` (`state/invariants.ts` 226); called by `runTick` when validating and at Night close | source-verified |
| Observation/alert | `get_infrastructure_status` (phase `*`, generated read schema), `observe-views.ts#projectInfrastructureView` `infrastructure.assets` and `projectAssetWatch` row (kind `ditch`, `affects: ['field_access','drainage']`, `dueDay`, `overdueDays`, `enablingTool`); no notice is emitted at registration | source-verified |
| Ledger / NAV settlement | ledger: debit `structures` 100,000c, credit `cash` 100,000c (`postLedgerEntry`); NAV: `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` = `registrationCostCents ?? infrastructureRegistrationCostCents(kind)` × condition/100, no failure deduction; registration therefore moves total NAV by 0 (cash → structures) | source-verified |
| Exact source symbols | `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureDueDay`, `infrastructureRegistrationCostCents`, `addInfrastructureAsset`, `assertInfrastructureState`, `MAX_INFRASTRUCTURE_ASSETS`, `get_infrastructure_status` | source-verified |

## Identity notes

- `id` defaults to `${kind}-${state.clock.day}` when omitted, so two registrations
  of the same kind on the same day collide (`VALIDATION_ERROR`, no cash).
- `get_infrastructure_status` is a phase-`*` read; it has no declared
  `inputSchema`, so its generated provider schema is `{action}` only and it
  returns the whole inventory (no paging).
- `dispose_infrastructure_asset` removes the asset and the NAV entry (no cash).
  It does not recompute the persisted field derate — [DITCH-09](findings-and-fixes.md).

## Evidence class

`source-verified`. No runtime probe was run (no operator authorization).

