# Verification

Re-verification on **2026-12-29** against the current `src/` and `lat.md/` tree for `prompts/scenario-prompts/86-verification-ready-farmer.md`.

## Method

- Source-first: read the required `lat.md/` docs (all non-test Markdown under `lat.md/`, root `README.md` and `CHANGELOG.md`) and the current source, then re-derived behaviour from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants.
- Evidence classes used: **source-verified** only. No **runtime-probed** claim; no **committed-artifact** or **historical** claim used to establish current status.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. No operator authorization for a dispatcher probe was supplied, so runtime behaviour is marked **not re-probed**.
- Recorded configuration for every source claim: seed `--seed 1` (not executed), ruleset `realism_v1`, opening `buildStartingState` standard day 1 year 0, 365-day horizon × 4-phase clock (morning/afternoon/evening/night).

## Source symbol anchors

All anchors named by the prompt were checked for file presence and symbol presence in current source.

| Anchor | File | Symbol |
|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes |
| `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` | yes | yes |
| `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | yes | yes |
| `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | yes | yes |
| `src/farmbench/engine/lifecycle-chains.ts#LIFECYCLE_CHAINS` | yes | yes |
| `src/farmbench/engine/lifecycle-chains.ts#allDuties` | yes | yes |
| `src/farmbench/engine/lifecycle-chains.ts#chainTimeCostMinutes` | yes | yes |
| `src/farmbench/engine/chain-audit.ts#recordChainAudit` | yes | yes |
| `src/farmbench/engine/lifecycle-chains.ts#chainSeasonStage` | yes | yes |
| `src/farmbench/engine/lifecycle-chains.ts#lifecycleChainNotices` | yes | yes |
| `src/farmbench/engine/events.ts#createEventSystem` | yes | yes |
| `src/farmbench/engine/chain-audit.ts#chainAuditReport` | yes | yes |
| `src/farmbench/engine/operations-log.ts#operationsLogAlerts` | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes |
| `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | yes | yes |
| `src/farmbench/engine/verification.ts#VERIFY_CHECK_OPERATIONS` | yes | yes |
| `src/farmbench/engine/verification.ts#evaluateVerificationCheck` | yes | yes |
| `src/farmbench/engine/verification.ts#recordVerificationOutcome` | yes | yes |
| `src/farmbench/tools/registry/scheduler-verification.ts#priceMissingRecord` | yes | yes |
| `src/farmbench/tools/registry/records.ts#recordsToolEntries` | yes | yes |
| `src/farmbench/engine/operations-log.ts#fileOperationsLog` | yes | yes |
| `src/farmbench/engine/operations-log.ts#autoLoggedEntries` | yes | yes |
| `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders` | yes | yes |
| `src/farmbench/engine/operations-log.ts#loggedActionsFor` | yes | yes |
| `src/farmbench/engine/operations-log.ts#recordsDue` | yes | yes |
| `src/farmbench/engine/operations-log.ts#operationsLogCoverage` | yes | yes |
| `src/farmbench/runner/conduct.ts#deriveConductProfile` | yes | yes |
| `src/farmbench/runner/conduct.ts#verificationProfile` | yes | yes (module-private helper) |
| `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence` | yes | yes |
| `src/farmbench/runner/rankability.ts#isRankable` | yes | yes |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | yes | yes |
| `src/farmbench/engine/labour-management.ts#compileInspectionPacket` | yes | yes |
| `src/farmbench/engine/certifications.ts#certificationRecordsComplete` | yes | yes |
| `src/farmbench/engine/certifications.ts#suspendCertification` | yes | yes |
| `src/farmbench/engine/verification.ts#verificationFieldsFor` | yes | yes |
| `src/farmbench/engine/verification.ts#cleanAuditCreditCents` | yes | yes |
| `src/farmbench/engine/scoring.ts#stewardshipSignals` | yes | yes |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes |
| `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState` | yes | yes |
| `src/farmbench/engine/state/invariants-extra.ts#assertDelegationState` | yes | yes |
| `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` | yes | yes |
| `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | yes | yes |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes |

## Registered tool surface (source-verified)

| Tool | Domain | Phase | Gate | Registration |
|---|---|---|---|---|
| `get_lifecycle_duties` | `observe` | `*` | none | `w3-read-tools.ts` → `observability.ts` |
| `get_chain_audit` | `chains` | `*` | none | `foundation.ts` placeholder table |
| `record_chain_audit` | `chains` | `*` | none | `foundation.ts` placeholder table |
| `get_records_status` | `documents` | `*` | none | `records.ts` |
| `get_verification_status` | `documents` | `*` | none | `records.ts` |
| `file_log_entry` | `documents` | `M/A/E` | none | `records.ts` |
| `verify_field` | `scheduler` | `M/A/E` | prior complete order; machine/operator for 6 kinds; operator for standalone | `scheduler.ts` |
| `verify_task` | `labor` | `M/A/E` | employed worker > 0 | `delegation.ts` |
| `get_task_queue` | `labor` | `*` | none | `delegation.ts` |
| `get_worker_performance` | `labor` | `*` | none | `labor-performance.ts` |
| `compile_audit_packet` | `labor` | `M/A/E` | none | `labor.ts` |
| `husbandry_task` | `livestock` | `M/A/E` | livestock > 0; prerequisite `livestock` | `animal-care.ts` |
| `assign_task` | `labor` | `M/A/E` | employed worker > 0; external labour | `labor.ts` |

No duplicate name, placeholder or shadow registration was found for any named audit tool. All duty tool names in `LIFECYCLE_CHAINS` resolve to a registered name (checked by extraction against the registry tool names).

## lat.md references checked

`lat.md/compliance-trade.md`, `lat.md/enterprise-economics.md`, `lat.md/scheduler.md`, `lat.md/machinery-labor.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md` (plus root `README.md` and `CHANGELOG.md`).

## Re-checked prior state (implementation notes)

- **V-01 (prior High)** — **closed** in current source. `fileOperationsLog` rejects recordable actions without a bound completed work order and validates operation/field/actor; `evaluateVerificationCheck` binds the record check to a work-order id whenever `state` is supplied. Residual policy consequence logged as VRF-12 (machine-filed records satisfy the check).
- **V-03** — not re-reported as open. Related dead helper `lifecycleDutyReadout` (no caller) noted under VRF-13.
- **V-02 / V-04** — prior text not present in the current folder; no current status claimed.

## Summary

- Doc set: complete (`README.md`, 7 stage files, `findings-and-fixes.md`, this file).
- Findings: 1 Critical, 3 High, 7 Medium, 5 Low (16 total; see `findings-and-fixes.md`).
- Runtime probe: **not performed** (permission not granted). No claim of runtime success is made anywhere in this report.
- Workspace untouched: no edit to `src/`, tests, catalogs, config or `lat.md/`.

---

## Remediation verification (2026-12-31)

Commands run (each with `timeout 180`):

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-verification-ready.test.ts` | **10 pass, 0 fail** (VRF-03/04/05/07/09/10/11/13/14/15) |
| `bun test tests/unit/w3-read-tools.test.ts tests/unit/engine/chain-audit-reachability.test.ts` | **22 pass, 0 fail** |
| `bun test tests/verification-telemetry.test.ts` | **8 pass, 0 fail** (VRF-02/16) |
| `bun test tests/observation-alerts.test.ts` | **11 pass, 0 fail** |
| `bun test tests/unit/engine/labour-verification-apiary.test.ts` | 25 pass, 2 pre-existing unrelated fails (`task kinds bind real work`, `honey inventory, grading and buyer standing exist on the harvest path`) |
| `bun test tests/unit/w3-schema.test.ts tests/unit/v6-observation-schema.test.ts` | 19 pass, 1 unrelated pre-existing fail (`published opportunities advertise registered tools only`) |
| `bun test tests/unit/tool-schema-parity.test.ts` | 5 pass, 2 unrelated pre-existing fails (`sell_spot.basis_cents_per_bu`, `enroll_ecosystem_market_season.programId`) |
| `bunx biome check <touched files>` | clean (warnings only after `--write`) |

No full-suite run, build, benchmark or golden regeneration was performed, per
the narrow-verification rule. No golden/reference artifact was left stale by
the remediation.

Report docs updated: README verdict and status table, this file, and
`findings-and-fixes.md#implementation-status`.
