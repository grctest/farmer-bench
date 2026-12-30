# Stage 2 — Discovery and interaction

## Scope

The agent must be able to discover `regulator` standing and initiate the documented compliance
interaction through a public tool: filing a report (`file_report`). Readouts are `get_reputation`,
`get_nmp_status`, `get_notices` and the observation slices.

## Evidence matrix

| Gate | Tool / action | Registration and availability | Handler / mutation | Evidence class | Result |
|---|---|---|---|---|---|
| Exposed | `get_reputation` | `communityToolEntries` order 83, domain `community`, phase `*`, no `available`/`prerequisite`; schema admits `counterpartyId` (fallback list + `counterpartyId`/`counterparty_id` alias) | `community.ts:428–490`; reads `getCounterpartyReputation(state, 'regulator')`, returns id/score/violations/band | source-verified | pass |
| Exposed | `file_report` | `complianceToolEntries` order 34, domain `compliance`, phase `M/A/E`, no `available`/`prerequisite` | `compliance.ts:483–698`; dispatches on `report_type` | source-verified | pass |
| Exposed schema | `file_report` provider schema | generated closed schema from `fallbackArgKeysFor('file_report')`; the raw list includes `report_type`, `year_index`, `applicationDay`, `filedDay`, `daysLate`, `dailyPenaltyCents`, `capCents`; `mutationToolArgKeys` keeps `report_type` because `TOOL_ARG_KEYS_BY_NAME['file_report']` records it | `input-schema-fallbacks.json` / `registry.ts#fallbackInputSchema:449–474` | source-verified | pass |
| Exposed dispatch | `file_report` validation schema | `validationSchemaFor('compliance', true)` includes `report_type` through `VALIDATION_ARG_KEYS` (built from `TOOL_ARG_KEYS_BY_NAME`) | `registry.ts:261–284, 676–690` | source-verified | pass (this closes REG-04's `report_type` admission half) |
| Reachable discovery | `get_nmp_status` | `complianceToolEntries` order 40, phase `*` | returns `requirements: complianceRequirements(state)` with `kind: 'filing:<id>'`, `status`, `enablingTool: 'file_report'` (`compliance.ts:977–1030`) | source-verified | pass |
| Reachable deadline | observation `deadlines` | `namedDeadlines` loops `COMPLIANCE_FILING_REQUIREMENTS` with an unfiled fixed deadline and emits `enablingTool: 'file_report'` (`observe-alerts.ts:1083–1100`) | read from `state.programsState.applications` | source-verified | pass |
| Executed | `file_report(report_type='acreage_report'|'insurance_sales_closing'|'movement_records'|'lease_notice'|'prevented_planting_notice'|...)` | named-requirement branch (`compliance.ts:554–627`) writes `filed:<id>:<day>` into `state.programsState.applications` and returns `filingId/filedDay/dueDay/evaluation` | source-verified | pass |
| Executed | `file_report(report_type='application_records')` | earlier branch `fileAnnualNitrogenApplicationRecords` (`compliance.ts:430–480`) writes a versioned snapshot into `extendedSystems.compliance.annualNitrogenApplicationRecords` and increments `filings` | source-verified | pass |
| Executed | `file_report(report_type='construction_review')` | writes `construction_review:<year>:passed` via `recordConstructionReview` | source-verified | pass |
| Executed | `file_report(report_type='mmp'|'mmp_initial'|'mmp_annual_update')` | `fileManureManagementPlan` (`compliance.ts:64–270`) writes the plan, charges the modeled fee, increments `filings` | source-verified | pass |
| Rejected | `file_report` with unknown `report_type` | `compliance.ts:633–644` returns `VALIDATION_ERROR` with `knownReportTypes` and leaves state unchanged | source-verified | pass (REG-04 resolved) |
| Night interaction | `sweepComplianceFilings` | filing deadlines are settled by the Night sweeper (`lending-night.ts:167`), not at `file_report` call time | source-verified | pass |
| Not reachable | trigger/clear an inspection | no public tool writes `ComplianceViolation.inspected`; only `inspectionLotteryNight` (`compliance-night.ts:14–110`) does | source-verified | **finding REG-01** |

## Complete trace

1. `get_reputation` is registered in `communityToolEntries` (order 83) and is admitted by
   `providerVisibleTools()` (`registry.ts:1006`). Its provider schema comes from
   `fallbackInputSchema` + `mutationToolArgKeys`; `counterpartyId` is in
   `TOOL_ARG_KEYS_BY_NAME['get_reputation']` (raw fallback table).
2. The observation is built in `buildObservation` (`observe.ts:5582`), which appends
   `regulatorStanding: regulatorStandingView(state)` from `observe-views.ts:8863`, and the
   `reputation[]` row from `observe-views.ts:8099–8110`.
3. Discovery path for the interaction:
   - observation `deadlines` → `filing:<id>` with `enablingTool: 'file_report'`
     (`observe-alerts.ts:1083–1100`);
   - `get_nmp_status` → `requirements[]` with the same `enablingTool` and `recordId`
     (`compliance.ts:977–1030`).
4. `file_report` (`compliance.ts:483`) takes `report_type` through `stringArgAny(input,
   'report_type', 'reportType')`; a known id resolves `COMPLIANCE_FILING_REQUIREMENTS` and
   writes a `filed:<id>:<day>` marker (the clock day is authoritative; caller `filedDay` is not
   read).
5. `normalizeToolArgKeys` maps `report_type` (already snake) and `year_index` etc. at the invoke
   boundary; `validateToolArgs` runs the closed Ajv schema from
   `validationSchemaFor('compliance', true)`, and `unsupportedToolArgs` accepts `report_type`
   because it is in the recorded handler surface (`fallbackArgKeysFor`).
6. Night: `sweepComplianceFilings` (see stage 3) converts a late/missing filing into a fine and
   one `recordViolationReputation` hit; `inspectionLotteryNight` converts a caught violation into
   a fine and a reputation hit.

## Findings

- **REG-01 (Medium, open):** `regulatorStandingView.nextEnablingTool` returns `file_report` when
  `openViolations > 0`, but `file_report` cannot clear an open violation (only the Night
  inspection lottery does), and `get_reputation` when zero is read-only.
- **REG-04 (resolved):** provider schema and dispatch now admit `report_type`, and an unknown
  type returns `VALIDATION_ERROR` with `knownReportTypes` (`compliance.ts:633–644`).

## Status

**Pass with caveat.** Discovery and the public filing interaction are source-verified; the
inspection-clear path has no public trigger. Evidence class: `source-verified` only; no runtime
probe was executed.
