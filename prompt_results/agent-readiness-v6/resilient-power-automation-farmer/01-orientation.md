# Stage 1 — Orientation

Verdict: **Fully functional (source-verified; F-03 remediated 2026-12-31; full runtime not re-probed)**

The four orientation reads are admitted, available in every phase, and derive their
answers from persisted state rather than caller labels.

## Evidence matrix

| Tool / action | Exact provider schema (from `exportToolSchemas`) | Registry / domain / phase | Availability predicate | Handler | Engine read | Observation / alert | Evidence |
|---|---|---|---|---|---|---|---|
| `get_power_status` | Generated from `schemaWithExtraArgs('get_power_status','operations', { generatedKwh: number>=0 })`; admits `generatedKwh` (plus the unscoped fallback union — F-03) | `operations.ts#operationsToolEntries` (order 80) / `operations` / `*` | `isAgentAdmitted` true; no `prerequisite`/`available`; no placeholder | `operations.ts` invoke (line ~1060) | `extendedSystems.power`; `powerAvailable`; `lowGeneratorReserveAlert`; `powerExportQuoteCents` | readiness (`powerAvailable`), `lowReserveAlert`, `lastNightExecutions`, `standaloneSurplus`, `lastExportDay` | source-verified |
| `get_automation_status` | Generated read schema: `action`, `assetId`, `days`, `fromDay`, `limit`, `mode`, `toDay`, `yearIndex`, `zone_id`, `dry_run` | `operations.ts` (order 78) / `operations` / `*` | same | `operations.ts` invoke (line ~947) | `automation.rules`; `automationAssets.assets`; `automationLoadKw`; `automationLabourHoursForState`; `installedSecurityCameras`; `theftDeterrenceFactor` | per-asset `wornOut`, `serviceDue`, `enablingTool`; `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`, `conditionAlerts` | source-verified |
| `get_infrastructure_status` | Generated read schema: `days`, `fromDay`, `inventoryLotId`, `limit`, `mode`, `toDay`, `yearIndex`, `zone_id`, `dry_run` | `infrastructure.ts` (order 59.94) / `operations` / `*` | same | `infrastructure.ts` invoke (line ~446) | `extendedSystems.infrastructure.assets`; `infrastructureKindFactor`; `infrastructureServiceFactor`; `infrastructureFieldGate` | per-asset condition, `failed`, `overdueDays`, `daysUntilDue`, `serviceFactor`, `serviceAvailable`, `waterServiceAvailable`, `enablingTool` (`repair_infrastructure_asset` / `inspect_infrastructure_asset`), field `blockingCode` | source-verified |
| `get_machinery_status` | Generated read schema: `cursor`, `days`, `fromDay`, `implement_id`, `limit`, `machine_id`, `mode`, `to_day`, `year_index`, `zone_id`, `dry_run` | `machinery.ts` (order 43) / `machinery` / `*` | same | `machinery.ts` invoke (line ~655) | `state.machinery.machines`; `machineGrounded`; `machineHoursUntilService`; `lowFuelReserveObservation`; `coldStartFailureRisk`; `contractorMarketView` | condition, engine hours, out-of-service, service due, fuel/cold regime, lease countdown, repair state | source-verified |

## Full end-to-end trace

1. **Registration** — every tool is an ordered entry in its domain group; the group
   arrays are assembled into `TOOL_REGISTRY` in `src/farmbench/tools/registry.ts`
   (line 882). `TOOL_BY_NAME` asserts no duplicate names at construction
   (lines ~965–970). No placeholder or shadow registration exists for these names
   (`PLACEHOLDER_TOOL_NAMES` at line 1187; no `placeholder: true` entries exist in
   `src/farmbench/tools/`).
2. **Provider visibility** — `providerVisibleTools()` (line 1006) returns
   `TOOL_REGISTRY` plus agent-admitted aliases through `isAgentAdmitted` (line 1000).
   `exportToolSchemas()` (line 1208) exports exactly that set.
3. **Availability** — `availableToolsForState(state, phase)` (line 1092) filters by
   phase (`toolsForPhase`), `isAgentAdmitted`, optional `tool.available`, optional
   domain `prerequisite`, the external-labour gate, and the livestock-only set. None
   of the four orientation tools declares a `prerequisite` or `available` predicate
   and none is in `LIVESTOCK_ONLY_TOOLS`; all declare phase `*`, so they are
   available in Morning, Afternoon, Evening, Night and Reflection.
   `toolsForPhase` (line 1075) normalises phase codes through `PHASE_NAMES_BY_CODE`.
4. **Dispatch** — `invokeTool` (`src/farmbench/runner/dispatcher.ts`, line 961)
   keys idempotency, freezes the pre-call snapshot, and calls `invokeToolCore`
   (line 1124). `invokeToolCore` validates the tool name through `findTool` +
   `isAgentAdmitted`, enforces phase (`isToolAvailableInPhase`), rejects Night
   mutations, enforces `tool.prerequisite` and `availableToolsForSession`, then
   validates shape and the declared schema through `validateToolArgs`
   (`src/farmbench/runner/tool-validation.ts`, line 252) after
   `normalizeToolArgKeys` (`registry-types.ts`, line 354). Read-only tools are
   admitted in reflection by `availableToolsForSession`.
5. **Handler → engine** — each handler reads persisted state only; no caller value
   can supply power state, asset condition, or fuel. They do not mutate state.
6. **Persisted truth** — power seam (`extendedSystems.power`), automation assets
   (`extendedSystems.automationAssets.assets`), automation rules
   (`automation.rules`), and infrastructure assets
   (`extendedSystems.infrastructure.assets`). Invariants are asserted after every
   mutating tool via `assertStateInvariants`
   (`src/farmbench/engine/state/invariants.ts`, line 256), which also calls
   `assertInfrastructureState` (`infrastructure-assets.ts`, line 3230) and
   `assertLeverageState` (`invariants-extra.ts`, line 393).
7. **Observability** — `buildObservation` (`src/farmbench/engine/observe.ts`) plus
   `observe-alerts.ts` publish power-outage alerts, generator-fuel deadlines and
   automation advisories; the asset watch maps a `generator` row to the `power`
   affect and points a healthy row at `get_power_status`.
8. **Settlement** — these are read-only; no ledger or NAV posting occurs in this
   stage.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | One registry entry each; correct `operations`/`machinery` domains; phase `*`; provider-visible |
| Reachable | Pass | No prerequisite/availability gate; admitted on the opening farm |
| Executed (read path) | Pass | Dispatcher routes to the real handler; copies state unchanged |
| Effective | Pass | Reads persisted truth (`power`, `automationAssets`, `infrastructure.assets`, fleet) |
| Observable and recoverable | Pass | Enabling tools named for failed/worn assets and low fuel |
| Settled and durable | n/a | Read-only |
| Repeatable and economical | n/a for reads | — |

## Notes / findings

- **F-03**: `get_power_status` uses `schemaWithExtraArgs`, which builds from
  `fallbackArgKeysFor` and therefore exports the ~230-property global fallback union
  rather than the documented read-only narrowed surface
  (`lat.md/tool-catalog.md` — "Provider schema surface").
- `get_machinery_status` accepts `machine_id` rather than the bare `machine_id`
  alias set; handler ignores unknown args and the read path is advisory.
- `get_automation_status` correctly discloses `security.cameraEffect` and the
  `notice_only` truth from `AUTOMATION_ASSET_EFFECTS`.

## Post-remediation status (2026-12-31)

F-03 is implemented and verified: `schemaWithExtraArgs` now builds from the
handler's strict recorded argument surface plus declared extras, so
`get_power_status` exports `action`, `generatedKwh` and `dry_run` instead of the
global fallback union. The original finding text above is preserved as the
pre-remediation snapshot.
