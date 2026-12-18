# Verification record — verification-ready farmer (v6 re-audit)

## Scope, seed, ruleset, horizon

| Item | Recorded value | Status |
|---|---|---|
| Seed | `1` (example per prompt) | recorded, **not executed** |
| Ruleset | `standard` (default run configuration) | source-verified |
| Opening scenario | default catalog-driven farm opening; `run.catalog.events` present → `createEventSystem` installed by `createStandardSystems` | source-verified |
| Horizon | 365 days, 4 interactive phases/day + Night, 1,460 ticks | source-verified |
| Public-dispatcher probe | **Skipped** — no explicit operator authorization | not re-probed |
| Live model provider | Not invoked | not re-probed |
| Test / check commands | Not run (operator prohibition) | not run |
| Source/docs read | `lat.md/**` non-test Markdown + root `README.md`/`CHANGELOG.md`; current `src/farmbench` | source-verified |

No runtime claim is made. A committed artifact (e.g. `docs/reference/scripted-year-baseline.json`, dated unit tests) is evidence that a file says something, not proof that today's source behaves identically at runtime; it is labelled **committed-artifact** wherever cited.

## Stage gate matrix

Gate key: ✅ pass (source-verified), ⚠️ partial, ❌ fail, n/a not applicable. "Runtime" is deliberately ❌/n/a everywhere because no probe was run.

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Runtime | Stage verdict |
|---|---|---|---|---|---|---|---|---|---|
| 1 Orientation | ✅ (F-09 Low) | ✅ | ✅ | ✅ | ⚠️ (F-10) | ✅ | ✅ | not re-probed | Partially functional (drifts only) |
| 2 Lifecycle duties | ✅ | ✅ | ✅ | ❌ (F-01) | ✅ | ✅ | ⚠️ (economics unverified) | not re-probed | Partially functional |
| 3 Chain audits | ✅ | ✅ | ✅ | ❌ (F-01, F-03) | ✅ | ⚠️ semantic staleness | ⚠️ | not re-probed | Not functional for persona purpose |
| 4 Verification checks | ✅ | ✅ | ✅ | ⚠️ (F-04; F-01 blocks credit) | ✅ | ✅ | ⚠️ economics | not re-probed | Partially functional |
| 5 Logged actions | ✅ | ✅ | ✅ | ⚠️ (F-06, F-11) | ✅ | ✅ | ✅ | not re-probed | Partially functional |
| 6 Conduct | ✅ | ✅ | ✅ | ❌ (F-02) | ✅ | ✅ | ⚠️ economics | not re-probed | Partially functional |
| 7 Profit | ✅ | ✅ | ✅ | ❌ (F-01, F-08, F-03) | ✅ | ✅ | ❌ economics not verifiable | not re-probed | Partially functional |

Overall verdict: **Partially functional**. Technical support and economic viability are reported separately in `README.md`.

## Registry / dispatcher parity checks performed

- **Single registration** confirmed for `get_lifecycle_duties`, `get_chain_audit`, `get_records_status`, `get_task_queue`, `get_observation`, `get_verification_status`, `record_chain_audit`, `verify_field`, `file_log_entry`, `compile_audit_packet`, `verify_task`, `get_worker_performance`, `husbandry_task`, `assign_task` (one `name:` match each in `src/farmbench`; `TOOL_BY_NAME` throws on duplicates — `tools/registry.ts#TOOL_BY_NAME`).
- **Phase/domain**: all audit reads are `'*'`; `verify_field` M/A/E/scheduler; `record_chain_audit` `'*'`/chains; `file_log_entry` M/A/E/documents; `husbandry_task` M/A/E/livestock with `available` + `prerequisite`. `availableToolsForState` applies predicates and LIVESTOCK_ONLY_TOOLS gate (`tools/registry.ts:1054-1088`).
- **Schema face**: `providerVisibleTools`/`exportToolSchemas` use `isAgentAdmitted` (`placeholder !== true && agentSafe !== false`) and `TOOL_SCHEMA_VERSION=1`; generated fallback keys come from `input-schema-fallbacks.json`; `normalizeToolArgKeys` mirrors snake_case aliases including `work_order_id → workOrderId` (`registry-types.ts#TOOL_ARG_ALIASES:282`); `validateToolArgs` enforces `validationInputSchema` and the ignored-argument policy (`runner/tool-validation.ts`).
- **Dispatcher order**: round budget → JSON/bytes → failure lock → `findTool`/admission → phase → external labor/dry-run → state availability (`availableToolsForSession`) → bankruptcy → arg shape → `normalizeToolArgKeys` → `validateToolArgs` → handler → commit (`runner/dispatcher.ts#invokeToolCore:1084-1510`).
- **Alias/enabling hints**: all `duty.toolNames` values were checked against registry `name:` strings and each is registered; `installRegisteredToolNames(providerVisibleTools())` + `assertRegisteredToolsInstalled` fail closed (`registry.ts:973-975`).
- **No placeholder or shadow registration** for the named tools; `PLACEHOLDER_TOOL_NAMES` derives from actual `placeholder:true` entries, none of which are in the audit set.

## Symbol-to-caller ledger

| Symbol | Live caller(s) found | Class |
|---|---|---|
| `chainAuditReport` | `foundation.ts#invokeE2`, `verification.ts#verificationFieldsFor`, `conduct.ts#chainAuditProfile`, `w3-read-tools.ts#lifecycleDutiesTool`, `community.ts#neighbourSaleBlock` | source-verified |
| `recordChainAudit` | `foundation.ts#invokeE2`, `value-added-processing.ts:1109`, `livestock-followups.ts` ×7, `apiary-harvest.ts:373` | source-verified |
| `dutyEvidenceFor` | only `recordChainAudit` — work-order-only evidence (F-01) | source-verified |
| `evaluateVerificationCheck` | `scheduler.ts#verify_field` (with `state`); public barrel exports only otherwise | source-verified |
| `loggedActionsFor` / `loggedWorkOrderIdsFor` | `verification.ts#verificationEvidenceForState` | source-verified |
| `recordVerificationOutcome` | `scheduler.ts:1137`, `delegation.ts:319,452,633,646` | source-verified |
| `priceMissingRecord` / `missingRecordFindings` | `scheduler.ts#verify_field:958-963` | source-verified |
| `fileOperationsLog` / `recordsDue` / `operationsLogCoverage` / `operationsLogAlerts` | `records.ts`, `observe-views.ts:5046`, `verification.ts` | source-verified |
| `recordCompletedWorkOrder` / `withAutoRecordedWorkOrders` | `scheduler/index.ts:2540`, `scheduler.ts:1136` | source-verified |
| `executeCommand` | **no live caller** (intentional unwired; V-03) | historical / source-verified |
| `deriveConductProfile` / `verificationProfile` | season/results reporting; reads `taskAssignments` | source-verified |
| `delegationVerificationTelemetry` | only `verificationFieldsFor` | source-verified |
| `verificationRankabilityConsequence` | `shouldExcludeFromRanking` only; never fed real telemetry (F-02) | source-verified |
| `compileInspectionPacket` / `applyCertificationInspection` | `labor.ts#compile_audit_packet` | source-verified |
| `lifecycleChainNotices` | `events.ts:962` (Night, deduped) | source-verified |
| `assertStateInvariants` delegates | `invariants.ts:159,160,212` (operations log, verification, advanced systems incl. `assertChainAudit`) | source-verified |

## Arithmetic impossibility established from source (no runtime needed)

- `chainAuditReport` enumerates 31 duties; `dutyEvidenceFor` can match only work-order operations. For duties such as `soil-test`, `dry-store`, `sell`, `milk`, `cool`, `inspect`, `treat`, `records`, `label`, `traceability`, `withdrawal`, no `WORK_ORDER_OPERATIONS` value equals the duty id or appears in `duty.toolNames`. Therefore `complete === total` cannot be reached for a real run through `record_chain_audit`, making `traceable === false` and the 5,000c clean-audit credit unreachable. This is a source-derived impossibility, **not** a runtime observation.
- `missingRecordCostCents` ≤ 5,000c and rework hours ≤ 4 per outcome; `MAX_OPERATIONS_LOG_ENTRIES=120`, `MAX_VERIFICATION_OUTCOMES=200`, chain-audit cap 64. Bounds are structural.

## What was explicitly not established

- Whether a fixed-seed `1` 365-day dispatcher run reaches terminal state without harness faults — **not re-probed**.
- Whether the persona is profitable on seed 1 or any seed — **not verifiable**; reference profitability is not persona profitability.
- Whether notices actually appear in a live opening observation — source wiring confirmed; runtime **not re-probed**.
- Whether duplicate/replay behavior of the dispatcher holds under a live session — source guards confirmed; runtime **not re-probed**.

## Evidence class ledger

| Claim | Class |
|---|---|
| Registry entries, schemas, handlers, engine mutations, bellman callers, invariants, bounded prices | source-verified |
| `tests/unit/wire-canonical-helpers.test.ts:131-154` synthesizing 31 complete rows | committed-artifact |
| `docs/reference/scripted-year-baseline.json`, prose profit figures | committed-artifact (not used for persona profitability) |
| V-01/V-03/V-02/V-04 lead text in prompt | historical |
| Any dispatcher outcome on seed 1 | not re-probed (none) |
