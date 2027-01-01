# Findings and fixes — grain dryer controller

Re-derived from the current tree (2026-12-28). Evidence class: source-verified.
No runtime probe was executed. Each finding states the exact symbol fix and a
proposed positive/negative regression.

## GDC-F1 — High — Night drying under-bills metered fuel on overflow lots

- **Where:** `src/farmbench/engine/automation-effects.ts#autoGrainDrying`.
- **What:** fuel gallons are computed as
  `dryerBatchFuelGallons(plan.acceptedBu, (lot.moisturePct - targetPct) * (plan.acceptedBu / lot.quantity), DRYER_FUEL_GALLONS_PER_BU_PER_POINT)`.
  `planDryerBatch` already computes fuel for the accepted bushels at full
  moisture removal, so scaling `removedPct` by `acceptedBu / lot.quantity`
  multiplies the burn by the acceptance fraction twice. The manual `dry_batch`
  path (`src/farmbench/tools/registry/storage.ts`) prices the accepted bushels at
  full points. For a 7,000 bu lot with 4,500 bu accepted the Night path bills
  ~64 % of the manual fuel.
- **Fix:** compute fuel on the accepted bushels at full points, e.g.
  `dryerBatchFuelGallons(plan.acceptedBu, lot.moisturePct - targetPct, DRYER_FUEL_GALLONS_PER_BU_PER_POINT)`
  (or derive gallons from `plan.fuelLitres / DRYER_LITRES_PER_GALLON`).
- **Positive regression:** 7,000 bu corn at 20 %, dryer 500 bu/h → Night fuel
  equals `dry_batch` fuel for the 4,500 accepted bushels; ledger `fuel_expense`
  matches.
- **Negative regression:** 1,000 bu lot at 20 % → fuel is unchanged and equals
  the manual path; an already-dry lot → no ledger posting.

## GDC-F2 — Low — Scale-gate refusal names a read-only enabling tool

- **Where:** `src/farmbench/tools/registry/operations.ts` `buy_automation`
  refusal data (`enablingTool: 'get_automation_status'` for `SCALE_NOT_MET`).
- **What:** the refusal cannot be resolved by `get_automation_status`; acreage
  must be added via `create_lease` or `buy_land`. The data does disclose
  `minScale`/`scaleBasis`/`currentScale`, so the agent can infer the gap, but
  the named next tool is wrong.
- **Fix:** return `enablingTool: 'create_lease'` (or `buy_land`) for
  `SCALE_NOT_MET`, or add an explicit `nextEnabledTool` field.
- **Positive regression:** buying with 40 acres returns `SCALE_NOT_MET` and an
  enabling tool that can add acreage.
- **Negative regression:** buying with 120 acres succeeds (no refusal).

## GDC-F3 — Low — `AUTOMATION_NO_CASH` maps to `pay_payroll`

- **Where:** `src/farmbench/engine/observe-alerts.ts` `NOTICE_TOOL_BY_CODE`
  (`AUTOMATION_NO_CASH: 'pay_payroll'`).
- **What:** the dryer controller's metered-fuel cash shortfall is not resolved
  by paying payroll. The note carries no `enablingTool`, so the map entry is the
  visible recovery hint.
- **Fix:** map `AUTOMATION_NO_CASH` to `borrow_operating_line` (and optionally
  mention selling grain).
- **Positive regression:** a cash-poor drying Night emits the notice with
  `enablingTool: 'borrow_operating_line'`.
- **Negative regression:** a funded drying Night emits no `AUTOMATION_NO_CASH`.

## GDC-F4 — Low — snake-case `asset_id` not admitted by the closed schema

- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts`
  (`AUTOMATION_HANDLER_ARG_KEYS = { set_automation: ['assetId'] }`) and
  `src/farmbench/tools/input-schema-fallbacks.json` (`tools.set_automation`).
  `operations.ts#sell_automation` likewise adds only `assetId`.
- **What:** the `set_automation` handler reads `stringArgAny(input, 'assetId',
  'asset_id')` and `sell_automation` reads `assetId`/`asset_id`, but `asset_id`
  is not in the exported closed schema or in `TOOL_ARG_ALIASES`, so a caller
  using the snake alias fails Ajv as an unexpected property.
- **Fix:** add `asset_id` to `AUTOMATION_HANDLER_ARG_KEYS`/`tools.set_automation`
  and add an `asset_id` alias entry; add `asset_id` to the `sell_automation`
  extra schema.
- **Positive regression:** `set_automation` with `asset_id` validates and binds.
- **Negative regression:** an unknown `asset_id` returns `UNKNOWN_ID`.

## GDC-F5 — Low — stale `AUTOMATION_DRYER_UNSERVICED` / `AUTOMATION_NO_DRYER_FUEL` notice-tool map

- **Where:** `src/farmbench/engine/observe-alerts.ts` `NOTICE_TOOL_BY_CODE`
  (`AUTOMATION_DRYER_UNSERVICED: 'service_automation'`,
  `AUTOMATION_NO_DRYER_FUEL: 'refuel'`).
- **What:** the effect's own note for `AUTOMATION_DRYER_UNSERVICED` names
  `manage_storage` (the live repair path for the persisted `state.dryer`), and
  the dryer tank refuel is `manage_storage action=refuel_dryer`, not the yard
  diesel `refuel` tool. The map entries would mislead any notice that omits its
  own `enablingTool`.
- **Fix:** map both to `manage_storage` (the effect note's own enabling tool).
- **Positive regression:** `noticeEnablingTool({code:
  'AUTOMATION_DRYER_UNSERVICED'})` returns `manage_storage`.
- **Negative regression:** `AUTOMATION_SERVICE_DUE` still returns
  `service_automation`.

## GDC-F6 — Low — observation-completeness gaps

- **Where:** `src/farmbench/tools/registry/operations.ts#get_automation_status`
  and `src/farmbench/engine/automation.ts#runNightAutomations`
  (`AUTOMATION_RULE_ADVISORY` notice).
- **What:** `get_automation_status` omits `lastNight`/`lastAutomationNight`
  (the agent must call `get_power_status` or read the observation block); the
  `AUTOMATION_RULE_ADVISORY` notice has no `enablingTool` property and is absent
  from `NOTICE_TOOL_BY_CODE`.
- **Fix:** add `lastNight: state.extendedSystems?.lastAutomationNight ?? null`
  to the status payload; attach `enablingTool` to each advisory branch
  (`set_automation`, `service_automation`, `buy_automation`) and register
  `AUTOMATION_RULE_ADVISORY` (default `set_automation`).
- **Positive regression:** workers read last execution from
  `get_automation_status` and receive a machine `enablingTool` on the advisory.
- **Negative regression:** applying an enabled rule still reports
  `AUTOMATION_EXECUTED` without an advisory.

## GDC-F7 — Low — 8 kW grid draw is not priced

- **Where:** `src/farmbench/engine/power-system.ts` (no consumption billing) and
  `automation-effects.ts#autoGrainDrying`.
- **What:** the controller's 8 kW is an availability gate only. On the grid-up
  path no utility cost is posted; only outage nights post generator fuel.
- **Fix (if metered grid draw is intended):** add a metered daily kWh charge
  from `installedAutomationLoadKw` at `POWER_BUY_CENTS_PER_KWH` in the Night
  power pass, or document the omission as intentional.
- **Positive regression:** a grid-up Night with an 8 kW asset posts the expected
  utility debit (if adopted).
- **Negative regression:** no asset → no charge.

## Resolved / not reproducible in current source

- `AUTOMATION_ASSET_WORN_OUT` now maps to `service_automation` (prior caveat
  resolved).
- `MAX_DRYING_AIR_TEMP_C` is exported and published through
  `tools/registry/observability.ts`, `infrastructure.ts` and `storage.ts`.
- `sellAutomationAsset` is live through `sell_automation`.
- `automationServiceObservation`, `automationAssetConditionAlerts` and
  `lowGeneratorReserveAlert` all have live (non-test) callers.
- D-F1: the `state.dryer`-absent provisional fallback is unreachable on the
  Night path because `autoGrainDrying` early-returns with `AUTOMATION_NO_DRYER`;
  the remaining unit-named fallback is dead. No active defect.

## Implementation status (2026-12-31)

All seven findings are resolved. Every item is implemented and verified by a
targeted test or probe run in this environment, except GDC-F7 which is resolved
as an intentional design choice (the finding's own second option).

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| GDC-F1 | High | Implemented and verified | `src/farmbench/engine/automation-effects.ts#autoGrainDrying` (fuel now `dryerBatchFuelGallons(plan.acceptedBu, lot.moisturePct - targetPct, DRYER_FUEL_GALLONS_PER_BU_PER_POINT)`) | `tests/unit/engine/grain-dryer-controller-readiness.test.ts` GDC-F1 (3 tests); `/tmp/probe-gdc-f1.ts` before 140,434c / after 218,410c for a 7,000 bu 20 % lot with a 500 bu/h dryer (manual 450 gal = 218,410c) |
| GDC-F2 | Low | Implemented and verified | `src/farmbench/tools/registry/operations.ts#buy_automation` (`SCALE_NOT_MET` → `enablingTool: 'create_lease'`) | readiness test GDC-F2: 40-acre refusal names `create_lease`; 120-acre purchase returns `OK` |
| GDC-F3 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (`AUTOMATION_NO_CASH` → `borrow_operating_line`); `automation-effects.ts#autoGrainDrying` cash note carries `enablingTool` | readiness test GDC-F3: map value + cash-poor Night note `enablingTool: 'borrow_operating_line'` |
| GDC-F4 | Low | Implemented and verified | `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (`asset_id: 'assetId'`); `src/farmbench/tools/input-schema-fallbacks.ts#AUTOMATION_HANDLER_ARG_KEYS` (set/sell/service `asset_id`) | readiness test GDC-F4: provider schema exposes `asset_id`; `set_automation` binds via `asset_id` and `assetId`; unknown `asset_id` returns public `NOT_FOUND` (internal `UNKNOWN_ID`) |
| GDC-F5 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (`AUTOMATION_DRYER_UNSERVICED`/`AUTOMATION_NO_DRYER_FUEL` → `manage_storage`); `automation-effects.ts#autoGrainDrying` fuel note carries `enablingTool`; new `src/farmbench/tools/registry/storage.ts#repairDryer` + `manage_storage action=repair_dryer` (wired to `infrastructure-assets.ts#serviceDryer`) | readiness test GDC-F5: map values, short-tank note `enablingTool: 'manage_storage'`, `repair_dryer` restores an out-of-service dryer for 15,000c and refuses with `NO_REPAIR_NEEDED` / `INSUFFICIENT_FUNDS` |
| GDC-F6 | Low | Verified (already satisfied in tree) | No change required: `operations.ts#get_automation_status` already publishes `lastNight`; `automation.ts#runNightAutomations` already attaches `enablingTool` to `AUTOMATION_RULE_ADVISORY`; `NOTICE_TOOL_BY_CODE` already maps it to `set_automation` | readiness test GDC-F6 |
| GDC-F7 | Low | Resolved as intentional design (documented) | None | Source: the engine prices no grid electricity consumption for any load (`POWER_BUY_CENTS_PER_KWH` is used only for standalone-solar export quotes); the controller's 8 kW is enforced as an availability/backup gate (`powerAvailable`/`automationLoadWithinBackup`) and outage generator fuel is metered (`advancePowerNight`). A 24/7 installed-kW charge would be a new, unrelated economic model. |

### Additional correctness issue fixed in the same scope

- **Persisted dryer repair seam was a dead end.** `infrastructure-assets.ts#serviceDryer`
  had no live caller, and `dry_batch` answered `DRYER_BROKEN` with
  `enablingTool: 'repair_infrastructure_asset'`, a tool that only repairs
  `extendedSystems.infrastructure.assets` (never `state.dryer`). Added
  `manage_storage action=repair_dryer` → `serviceDryer`, changed the manual
  `DRYER_BROKEN` hint to `manage_storage`/`repair_dryer`, and updated the tool
  description (`docs/reference/tools/storage.json`, `src/_astro/src/game/action-fields.ts`).
  Verified by the readiness test and the updated DRYER-005 regression.

### Intentional behavior changes and artifact impact

- Night overflow fuel rises to match `dry_batch` (GDC-F1). Any committed golden
  or reference artifact that exercises a Night-dried overflow lot would carry a
  different fuel debit; no golden/reference artifact was regenerated (per
  instruction). The 24-tick canary does not buy a controller, and the published
  reference-year baseline is not re-derived here; the comparability impact is
  limited to overflow Night drying fuel.
- `set_automation` / `sell_automation` provider schemas now advertise the
  canonical snake `asset_id` (alias expansion keeps `assetId` valid at the
  validation boundary).
- `manage_storage` gains a `repair_dryer` action (15,000c priced service).
