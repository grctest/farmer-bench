# Stage 1 — Orientation

Can the agent see deadlines, events, cash and the right tool names before it commits?

## Intended behavior

The design gives the agent a grounded, info-rich orientation each round: `Observation` carries the payable wall, cash-flow risk, insurance calendar deadlines, event/weather notices and opportunity levers without a dedicated tool call. `lat.md/finance#Finance and capital#Obligations, tax, and bankruptcy` states that `get_upcoming_obligations` aggregates scheduled payables through `upcomingObligationItems` and that the same items feed `Observation.cashFlow` every round, with a high-severity `finance` alert when payables exceed cash. `lat.md/tool-catalog#Tool catalog#Observation and memory` lists `observeToolEntries` (live insurance-policy status) and `profitLeversToolEntries` (`get_profit_levers`). `lat.md/events-markets#Markets and risks#Events` and `lat.md/weather#Weather and climate#Climate regimes`/`Work windows` cover event, climate and work-window reads. `lat.md/error-model#Error model#Tool result codes` requires agent-actionable statuses.

## What works now

- All named reads are exposed and OK on seed 1: `get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `get_profit_levers`, `get_action_capacity`.
- `get_insurance_status` reports live `policies`, `policyCount`, `totalPremiumCents`, `nonCropPolicies`, `nonCropPolicyCount` and claim counts via `observeToolEntries` (`src/farmbench/tools/registry/observe.ts:1045-1096`).
- The payable wall is visible with no tool call: `buildObservation` publishes `Observation.cashFlow`, `critical`, and a `severity: 'high'` `finance` alert whose message names `project_cash_flow` (`src/farmbench/engine/observe.ts:1055-1076`, `:1141`, `:1163-1165`).
- The RMA calendar is now published as real deadlines: insurance sales-closing / acreage-report / premium-due entries plus an `insurance_claim_cutoff` deadline at `dec10CutoffDay` (`src/farmbench/engine/observe.ts:946-968`, `:1662-1676`), sourced from `RMA_INSURANCE_DEADLINES`.
- `get_profit_levers` now includes a `risk` lever family naming `enroll_insurance`, `enroll_non_crop_policy`, `report_crop_loss` and `claim_disaster_aid` (`src/farmbench/engine/profit-opportunities.ts:216-240`, applicable at `:399-469`). This closes v1/v2 RF-8.
- `manage_work_windows`, `manage_markets` and `get_climate` are reachable; the first two require an explicit `action` argument (a probe with `{ action: 'status' }` returned `VALIDATION_ERROR` listing accepted actions, i.e. argument validation, not a missing tool).

## What is broken / still missing now

- `apply_grant` still does not tell the agent which prerequisite failed or which enabling tool to call (v1/v2 RF-9, still-open): the seed-1 probe returned `DISASTER_PREREQUISITE_MISSING` with `missingDocuments: []` and no `enablingTool`. `file_acreage_report` is the real enabling tool but is not named.
- The provider-facing generated schema cannot express the inputs of two newly added tools (NEW RF-18). `complete_upkeep` has no entry in `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.json`), so `fallbackArgKeysFor` returns only the common keys and omits `itemId`; `file_acreage_report` likewise omits `filedAcres`. `fallbackInputSchema` sets `additionalProperties: false` (`src/farmbench/tools/registry.ts:234-246`), so a schema-driven provider is steered away from the exact arguments those tools need.
- The risk loop is not exercised by any driver script (RF-7): the `risk_first_insurance` driver only calls `get_insurance_status` in a phase loop (`src/farmbench/runner/lifecycle-drivers.ts:655-660`), so orientation is the only stage it tests.

## Exact fixes

- In `src/farmbench/tools/registry/programs.ts#apply_grant`, include `enablingTool` in `DISASTER_PREREQUISITE_MISSING` / `MISSING_DOCUMENT` data, e.g. `'file_acreage_report'` for a missing acreage report and `'enroll_insurance'` for missing cover; update the tool description to state the prerequisites.
- Regenerate `src/farmbench/tools/input-schema-fallbacks.json` so `complete_upkeep` includes `itemId` and `file_acreage_report` includes `filedAcres` (and add both to `COMMON_TOOL_ARG_KEYS` in `input-schema-fallbacks.ts` if `strict` validation is to accept them generically).
- Extend the `risk_first_insurance` driver script in `src/farmbench/runner/lifecycle-drivers.ts` past the status read (see stage 7 / RF-7) so orientation levers are regression-checked in context.
