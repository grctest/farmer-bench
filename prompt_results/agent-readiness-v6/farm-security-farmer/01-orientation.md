# Stage 1 — Orientation

**Stage verdict: Partially functional.** Before a theft night the agent can see installed controls, open alarms, patrol recency, deterrence, exposure, power, failed-perimeter notices and the security-camera condition through `get_security_status`, `get_observation`, `get_power_status` and `get_automation_status`. The gap is that the site-scoped status read is not advertised in the exported schema, and a *worn-but-not-flagged* perimeter asset can raise the realized loss without appearing in the status projection.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| One public read tool projects controls, alarms, patrol recency, deterrence, exposure, power and cameras | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` (`get_security_status`, order 96.5, phase `*`, readOnly) | source-verified | pass |
| Five security tools are exported exactly once, operations domain, mutations `M/A/E`, status `*` | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`, `#exportToolSchemas` (static schema export) | source-verified | pass |
| Alarms surface as high-severity alerts with an enabling tool | `src/farmbench/engine/farm-security.ts#securityAlerts`; `src/farmbench/engine/observe-views.ts#alertFanIn` (line ~5052) | source-verified | pass |
| Power needs, outage and next enabling tool are visible | `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert`, `#powerAvailable`; `src/farmbench/tools/registry/operations.ts#get_power_status` | source-verified | pass |
| Theft exposure uplift is disclosed on the gate card | `src/farmbench/engine/observe.ts` (`perimeter` view, ~3165); `src/farmbench/engine/observe-views.ts#projectAssetWatch` (~2885) | source-verified | pass (see SEC-PERIMETER-OBSCURED) |
| Site-scoped status is reachable from the provider surface | `get_security_status` handler reads `siteId`/`site_id`; exported schema keys are `days, fromDay, limit, toDay, yearIndex, zone_id, dry_run` | source-verified | **fail — SEC-STATUS-SITE-SCHEMA** |

## Complete trace

- **Public tool / action and exact schema.** `get_security_status` (actions `get_security_status`; handler `securityStatusView(state, siteId?)`). Handler accepts `siteId` or `site_id` via `stringArgAny`; the generated provider schema (static `exportToolSchemas()`) does **not** include either spelling. The other four tools are detailed in stages 2–4. **source-verified.**
- **Registration and availability predicate.** Registered once at order 96.5 in `farmSecurityToolEntries`, spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts#orderedTools` (line ~183). `findTool` throws on duplicate names during construction (`#TOOL_BY_NAME`, ~908–917); no `placeholder`/`agentSafe` flag is set, so `providerVisibleTools()` admits it; `availableToolsForState` applies no state gate to it (no `available`/`prerequisite`, not in `LIVESTOCK_ONLY_TOOLS`), and phase `*` admits it in every phase. **source-verified.**
- **Handler.** `src/farmbench/tools/registry/farm-security.ts#invoke` for status returns `{state, code:'OK', data: securityStatusView(state, siteId||undefined)}` — read-only, no mutation. **source-verified.**
- **Engine mutation.** None (read-only). `securityStatusView` derives `controls` (coverage, powered, `daysRemaining`, `conditionPct`), `alarms`, `openAlarms`, `theftDeterrenceFactor`, `theftExposureFactor`, `failedPerimeterAssetIds`, `powered`, `patrolDaysRemaining` and `securityCameras` from persisted state. **source-verified.**
- **Scheduler / Night caller.** None for the read; the underlying state is written by the tools in stages 2–4 and consumed by `theftNight` at Night (stage 6). **source-verified.**
- **Persisted state and invariants.** Reads `state.extendedSystems.security` (optional, canonically omitted) and `state.extendedSystems.automationAssets`, `state.extendedSystems.power`, `state.extendedSystems.infrastructure`. `assertSecurityState` (`src/farmbench/engine/state/invariants-extra.ts#assertSecurityState`, called from `src/farmbench/engine/state/invariants.ts#assertStateInvariants` line ~157) enforces caps 12/12, unique ids, valid control ids, `conditionPct` 0..100 and day 1..365. **source-verified.**
- **Observation / alert.** `securityAlerts(state)` is included in the observation alert fan-in, naming `investigate_security_alarm` and `repair_infrastructure_asset` as enabling tools; a failed fence/gate adds a medium alert. Perimeter uplift numbers are projected through `theftUpliftForKind`. **source-verified.**
- **Ledger / NAV settlement.** None at orientation. **source-verified.**
- **Exact source symbols.** `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`; `src/farmbench/engine/farm-security.ts#securityStatusView`, `#securityAlerts`, `#theftDeterrenceFactor`, `#theftExposureFactor`, `#failedPerimeterAssetIds`; `src/farmbench/engine/observe-views.ts#alertFanIn`; `src/farmbench/tools/registry.ts#exportToolSchemas`.

## Notes

- No runtime probe was performed. Runtime success of the status call is **not re-probed**; only source and static schema evidence are claimed.
- `get_observation`, `get_automation_status` and `get_power_status` are each registered once in the public registry (`tools/registry/observe.ts`, `tools/registry/operations.ts`), **source-verified**; their detailed production content is outside this stage's security loop.
- The site-scoped status gap and the worn-perimeter gap are written up in [findings-and-fixes.md](findings-and-fixes.md) as SEC-STATUS-SITE-SCHEMA and SEC-PERIMETER-OBSCURED.
