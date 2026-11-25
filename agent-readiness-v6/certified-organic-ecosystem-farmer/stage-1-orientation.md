# Stage 1 — Orientation

Stage verdict: Partially functional — every named read tool is registered and provider-visible, and certification/status views disclose transition flags, record gaps, credit status, and obligations; neither runtime dispatch nor a 365-day run was probed.

## Scope

`get_certifications`, `get_records_status`, `get_ecosystem_markets`, `get_upcoming_obligations`, `get_observation`, and `get_profit_levers` as the agent's discovery surface before any certification or credit action.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/certification.ts#certificationToolEntries` (`get_certifications`, phase `*`); `src/farmbench/tools/registry/records.ts#recordsToolEntries`; `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`get_ecosystem_markets`); `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`get_upcoming_obligations`); `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_observation`); `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` (`get_profit_levers`) | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` projects closed schemas; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` supplies fallback keys; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` normalizes snake_case ids | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (findTool, phase gate, `validateToolArgs`, `normalizeToolArgKeys`, `tool.invoke`) | source-verified |
| Handler | read-only handlers return data without state mutation, e.g. `src/farmbench/tools/registry/certification.ts#certificationToolEntries` (`get_certifications`), `src/farmbench/tools/registry/records.ts#recordsToolEntries` | source-verified |
| Engine mutation | none (read-only); `certificationStatus`, `certificationDaysRemaining`, `operationsLogCoverage`, `ecosystemNavCents` compute views | source-verified |
| Scheduler / Night caller | not applicable to read tools | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState` and `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` validate optional seams at commit boundaries | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` publishes alerts/opportunities; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` names enabling tools | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` feeds payable wall; `src/farmbench/engine/scoring.ts#computeDetailedNav` carries credit and log coverage adjustments | source-verified |

## Positive path

`get_certifications` returns `availablePrograms` with `transitionYears`, `premiumPct`, `unreachableThisRun`, `daysRemaining`, `recordCount`, `expectedRecords`, and `recordsComplete` (`src/farmbench/tools/registry/certification.ts#certificationToolEntries`). `get_records_status` returns coverage and `recordsDue` gaps (`src/farmbench/tools/registry/records.ts#recordsToolEntries`). `get_ecosystem_markets` exposes record status, NAV, and clawback (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`). `get_upcoming_obligations` is the payable wall; `get_profit_levers` lists prerequisite tools.

## Negative / guard path

Read tools are never phase-blocked (`phase: '*'` or `readOnly: true`). Unknown/corrupt optional seams are handled with neutral defaults; no state is mutated by discovery.

## Source citations

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`, `#providerVisibleTools`, `#exportToolSchemas`
- `src/farmbench/tools/registry/certification.ts#certificationToolEntries`
- `src/farmbench/tools/registry/records.ts#recordsToolEntries`
- `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun`, `#certificationRecordsComplete`
- `src/farmbench/engine/operations-log.ts#recordsDue`, `#operationsLogCoverage`
- `src/farmbench/engine/observe.ts#buildObservation`

## Findings

No stage-specific finding. Discovery is grounded in current source; runtime visibility under prompt truncation was not probed.
