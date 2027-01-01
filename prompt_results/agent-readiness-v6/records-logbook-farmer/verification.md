# Verification

Method: static, source-first re-derivation on 2026-12-29 against the current
`src/` and `lat.md/` tree. No `bun test`, no full check chain, no live model
provider, and no fixed-seed dispatcher probe were run (no explicit operator
authorization). Therefore no claim in this report is labelled
`runtime-probed`.

## Evidence-class rules applied

| Class | Meaning in this report |
|---|---|
| source-verified | read directly from current `src/` / `lat.md/` and arithmetic derived from published constants |
| committed-artifact | a checked-in reference artifact; dated, not proof of today's behaviour (none used as proof) |
| runtime-probed | observed from an executed dispatcher run (none) |
| historical | prior audit findings or prompt implementation notes (used only for IDs, never as proof) |

## Anchor re-check

Every symbol named by the prompt was confirmed present in the current tree
(file present, symbol present, and referenced beyond its declaration):

| Anchor | Status |
|---|---|
| `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas` | present, referenced |
| `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `#fallbackArgKeysFor` | present, referenced |
| `runner/tool-validation.ts#validateToolArgs` | present, referenced |
| `tools/registry-types.ts#normalizeToolArgKeys` | present, referenced |
| `runner/dispatcher.ts#invokeTool` | present, referenced |
| `tools/registry/records.ts#recordsToolEntries` | present, referenced |
| `engine/operations-log.ts#fileOperationsLog`, `#recordsDue`, `#operationsLogCoverage`, `#recordCompletedWorkOrder`, `#withAutoRecordedWorkOrders` | present, referenced |
| `tools/registry/scheduler.ts#schedulerToolEntries` | present, referenced |
| `engine/commands.ts#executeCommand` | present, referenced (marked `@intentional-unwired`) |
| `tools/registry/compliance.ts#complianceToolEntries` | present, referenced |
| `engine/compliance-system.ts#evaluateComplianceFiling` | present, referenced |
| `engine/compliance.ts#sweepComplianceFilings`, `#auditComplianceFilings`, `#sweepMmpDeadlines` | present, referenced |
| `engine/verification.ts#evaluateVerificationCheck`, `#recordVerificationOutcome`, `#verificationFieldsFor`, `#cleanAuditCreditCents` | present, referenced |
| `tools/registry/foundation.ts#foundationToolEntries` | present, referenced |
| `engine/chain-audit.ts#recordChainAudit` | present, referenced |
| `engine/lifecycle-chains.ts#allDuties`, `#chainTimeCostMinutes` | present, referenced |
| `tools/registry/programs.ts#programsToolEntries` | present, referenced |
| `engine/observe.ts#buildObservation` | present, referenced |
| `engine/ledger.ts#postLedgerEntry` | present, referenced |
| `engine/scoring.ts#scoreFarmRun` | present, referenced |
| `engine/state/invariants.ts#assertStateInvariants` | present, referenced |
| `engine/state/invariants-extra.ts#assertOperationsLogState` | present, referenced |

## lat.md references read

Read in full: `compliance-trade.md`, `information-programs.md`, `finance.md`,
`finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`,
`tools.md`, `lat.md`, `provenance-integrity.md`, plus root `README.md` and
`CHANGELOG.md`. No `plans/` or `deferred/` files were read.

## Source verification commands (not tests)

- `rg` over `src` for callers of each records/verification helper (callers
  reported inline in stage docs).
- Node read of `src/farmbench/tools/input-schema-fallbacks.json` for the
  `tools` fallback key vocabulary of the tools in scope.
- Symbol occurrence sweep for the 36 prompt anchors (all resolved).

## What source verification can and cannot establish

- It **does** establish the defects F-38-1 .. F-38-9 (e.g. the arithmetic
  showing a chain-duty total that can never be met, the missing
  `enablingTool` field, the omission of compliance deadlines from
  `upcomingNamedDeadlines`, and the caller-controlled `applicationDay`).
- It **does not** establish that any seed-1 365-day run reaches a given cash,
  NAV or audit outcome, nor that a dispatcher path succeeds at runtime.
- It does **not** establish persona profitability; the prompt's declared
  season (`seed 1`, `realism_v1`, `buildStartingState`, 365 days) was not
  executed.

## Summary

| Check | Result |
|---|---|
| Prompt source anchors resolved | 36 / 36 |
| Files cited present | all |
| `lat.md` docs read | 10 / 10 |
| Findings raised | 8 open (1 High, 4 Medium, 3 Low) + 1 closed prior note |
| Runtime-probed claims | 0 |
| Fixed-seed probe | not performed |
| `prior/` and `probes/` | untouched (not present in this folder) |

---

# Post-remediation verification (2026-12-31)

All commands run from `/workspace/farmer-bench` with `timeout 180`.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-records-logbook-farmer.test.ts` | **pass** — 13 tests, 36 expect() calls (F-38-1..F-38-9 regressions) |
| `bun test tests/unit/engine/operations-log.test.ts` | **pass** — 8 tests (fixture fix for `dueDay: null`) |
| `bun test tests/unit/engine/chain-audit-reachability.test.ts` | **pass** — 11 tests |
| `bun test tests/unit/w4-records.test.ts` | **pass** — 8 tests |
| `bun test tests/unit/agent-readiness-v6-movement-certificate-farmer.test.ts` | **pass** — 20 tests |
| `bun test tests/unit/entity-readiness/contractors-field-verification-inspector.test.ts` | **pass** — 39 tests |
| `bunx biome check` on all touched files | **pass** (warnings only, 0 errors) |
| `bun scripts/check-lat-coverage.ts` | ran; 0 new unanchored/duplicate issues attributable to this report (pre-existing repo-wide warnings remain) |

## Files changed

- `src/farmbench/engine/chain-audit.ts` — `chainApplicableToFarm`, applicable
  traceability, season/year-scoped work-order evidence, year/window-scoped
  value-added log evidence.
- `src/farmbench/engine/operations-log.ts` — `operationsLogAlerts` enabling tool
  + data, `recordsDue(state, limit)`, `agentLoggedWorkOrderIdsFor`.
- `src/farmbench/engine/verification.ts` — `settleCleanAuditCredit` shared
  helper, `recordVerificationOutcome` delegates to it, verification evidence
  uses agent-filed rows.
- `src/farmbench/tools/registry/records.ts` — `get_records_status` schema/limit
  slicing, `get_verification_status` unmet-prerequisite alignment,
  `file_log_entry` settles the clean-audit credit.
- `src/farmbench/tools/registry/compliance.ts` — state-derived movement
  application day, reject caller override.
- `src/farmbench/tools/registry/foundation.ts` — `record_chain_audit` settles
  the clean-audit credit.
- `tests/unit/agent-readiness-v6-records-logbook-farmer.test.ts` — new
  regression suite.
- `tests/unit/engine/operations-log.test.ts` — fixture `dueDay: null`.
- `lat.md/compliance-trade.md`, `lat.md/finance.md` — claim updates.

## What is still not runtime-probed

No fixed-seed 365-day dispatcher run was executed (out of scope / no operator
authorization). The rewards are proven through targeted engine/dispatcher tests,
not a season sweep.

## Unrelated pre-existing failures observed (not in scope)

- `tests/unit/engine/tax-compliance-night.test.ts` — 4 failing cases on the
  compliance Night sweeper (penalty totals) were observed and are not caused by
  this report's touched paths; left untouched.
- `tests/unit/tools/machinery-labour-configuration.test.ts` — 6 failing cases
  (fuel logistics, calibration/verification, tick-level reserve) observed and
  left untouched as unrelated/concurrent work.
