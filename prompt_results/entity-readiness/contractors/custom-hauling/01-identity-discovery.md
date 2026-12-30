# 1. Identity, service ID and how the agent discovers it

## Scope

Verify the service id is exactly `hauling`, the id's parameters and labels, the published discovery tools (`hire_contractor`, `get_contractor_market`, `get_machinery_status`, `get_shared_market`), the external-labor gate, and that hauling is not aliased to elevator `scheduleHaul`.

## Trace

| Gate | Trace | Evidence | Result |
|---|---|---|---|
| **Exposed** | `ContractorService` union includes `'hauling'`; `CONTRACTOR_SERVICE_IDS` includes it; `BASE_RATE_CENTS.hauling=700`, `PEAK_WEEK.hauling=31`, `SEASON_SPREAD_WEEKS=3`, `BASE_POOL_CREW_DAYS.hauling=60`, `CONTRACTOR_SERVICE_FOR_OPERATION.haul='hauling'`, `CONTRACTOR_SERVICE_ENABLING_TOOL.hauling='haul_load'`. `machinery.ts#CONTRACTOR_SERVICES` includes `hauling` once. `CONTRACTOR_SERVICE_LABELS.hauling='Custom hauling'`. | `src/farmbench/engine/contractor-capacity.ts:19-138`; `src/farmbench/tools/registry/machinery.ts:413-424` | source-verified |
| **Exposed (schemas)** | `hire_contractor` is `domain:'machinery'`, `action:'hire_contractor'`, `phase:'M/A/E'`; generated provider schema requires one of `service`/`operation` and one of `fieldId`/`field_id` (`REQUIRED_TOOL_ARGS`), and `exportToolSchemas` exports it once (schema version 1). `get_contractor_market` is `phase:'*'` with no required args. `get_machinery_status` is `phase:'*'` and publishes `contractor.quotes` per service. `get_shared_market` has closed `service`/`contractor_service`/`contractorService` enum over `PUBLISHED_CONTRACTOR_SERVICES`, which includes `hauling`. | `src/farmbench/tools/registry.ts:531-534,882-940,1092-1140,1208-1265`; `src/farmbench/tools/registry/machinery.ts:645-690,2081-2168`; `src/farmbench/tools/registry/foundation.ts:224-255`; `src/farmbench/tools/registry/advanced-systems.ts:190-200` | source-verified |
| **Reachable** | `hire_contractor` is available when `externalLaborAllowed(state)`; it is hidden by `availableToolsForState` when the run config disables external labor (`runConfig.allowExternalLabor === false`), and the dispatcher rejects it with `EXTERNAL_LABOR_DISABLED`. `get_contractor_market` and `get_machinery_status` are phase `'*'`. | `src/farmbench/tools/registry/machinery/hire-contractor.ts:231-245`; `src/farmbench/tools/registry.ts:1109-1111`; `src/farmbench/runner/dispatcher.ts:1234-1244`; `src/farmbench/tools/tool-codes.ts:96-102` | source-verified |
| **Executed** | Public dispatcher reached `get_contractor_market`, `get_machinery_status`, `get_shared_market service='hauling'` and `hire_contractor` for `hauling` in the fixed-seed probe. | `probes/probe-hauling-output.json#discovery`, `#bookedHire` | runtime-probed |
| **Effective** | Service id is not aliased to elevator `scheduleHaul`: `scheduleHaul` is not a registered name in this tree; `hire_contractor` returns `nextEnablingTool:'haul_load'` for recorded-only hauling and does not call the elevator delivery path. However the discovery readouts disagree on capacity/price (`get_shared_market` vs market; NPC share in booking) — see F-02/F-03/F-04. | `src/farmbench/tools/registry/machinery/hire-contractor.ts:1527-1541`; probe output `discovery`, `bookedHire` | source-verified + runtime-probed |
| **Observable & recoverable** | `get_contractor_market` returns `firstWeek`, `weekCount:8`, 8-week `quotes` with pool/booked/remaining/available/quote per service, `nextWeekWithCapacity`, `contractorScore`, `cancellationPct`; `get_machinery_status` returns the same 8-week surface under `contractor.quotes`; `get_shared_market` publishes `contractorSource` (`npc_arena` or `seeded_regional_market`). | `src/farmbench/tools/registry/machinery.ts:446-515,666-690,2081-2115`; `src/farmbench/tools/registry/foundation.ts:965-1066,1347-1375`; probe `discovery` | source-verified + runtime-probed |
| **Settled & durable** | No discovery-time state mutation; `get_contractor_market`/`get_machinery_status`/`get_shared_market` are read-only. | source | source-verified |
| **Repeatable & economical** | Service id is deterministic per seed; discovery requires no hidden state. Economic viability not established by discovery alone. | `src/farmbench/engine/contractor-capacity.ts:162-228` | source-verified |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Outcome |
|---|---|---|---|
| Service id is `hauling` | `src/farmbench/engine/contractor-capacity.ts#ContractorService` | source-verified | pass |
| Display name / constants | `#CONTRACTOR_SERVICE_LABELS`, `#BASE_RATE_CENTS`, `#PEAK_WEEK`, `#SEASON_SPREAD_WEEKS`, `#BASE_POOL_CREW_DAYS` | source-verified | pass |
| `CONTRACTOR_SERVICES` is present but unexported | `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` | source-verified | F-01 Low |
| Tool registration once | `hireContractorToolEntry`, `getContractorMarketToolEntry`, `TOOL_REGISTRY` | source-verified | pass |
| Provider schemas | `src/farmbench/tools/registry.ts#exportToolSchemas`, `REQUIRED_TOOL_ARGS` | source-verified | pass |
| External-labour hiding | `availableToolsForState` line 1109; `EXTERNAL_LABOR_GATED_TOOLS` | source-verified | pass |
| `get_shared_market` contractor source | `sharedMarketReport`, `contractorSource` | source-verified + runtime-probed | pass (`npc_arena`) |
| Read-tool capacity agreement | `contractorMarketView` vs `sharedMarketReport` | source-verified + runtime-probed | F-04 Medium |
| Rate agreement | `publishedRatePerAcreCents` vs `bookContractor` | source-verified + runtime-probed | F-03 High |
| Not aliased to elevator haul | `scheduleHaul` absent; `nextEnablingTool:'haul_load'` | source-verified + runtime-probed | pass |

## Findings

- **F-01 (Low)** `CONTRACTOR_SERVICES` is a non-exported constant in `machinery.ts`.
- **F-03 (High)** quoted rate is computed from adjusted remaining, charged rate from raw remaining.
- **F-04 (Medium)** `get_shared_market` top-level hauling capacity/price disagree with the market tool.

## Stage verdict

**Partially functional.** The identity, discovery surface and external-labour gating are present and reachable, but the discovery readouts do not agree on capacity/price (F-02 through F-04) and the named `CONTRACTOR_SERVICES` symbol is not importable (F-01).

