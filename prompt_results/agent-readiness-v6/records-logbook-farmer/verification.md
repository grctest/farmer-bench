# Verification — records-and-logbook farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables dated 2026-11-27. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`
- `lat.md/compliance-trade.md`, `lat.md/information-programs.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`
- `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` / `#availableToolsForState` / `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#fallbackArgKeysFor`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `tools/registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/records.ts#recordsToolEntries`; `engine/operations-log.ts#fileOperationsLog:176` / `#appendOperationsLogEntry:74` / `#allDueRecords:219` / `#recordsDue:245` / `#operationsLogCoverage:250` / `#recordCompletedWorkOrder:147` / `#withAutoRecordedWorkOrders`
- `src/farmbench/engine/commands.ts#executeCommand:69` (header `@intentional-unwired`)
- `src/farmbench/engine/scheduler/index.ts:2077` (`recordCompletedWorkOrder` live caller)
- `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`; `engine/compliance-system.ts#evaluateComplianceFiling`; `engine/compliance.ts#sweepComplianceFilings` / `#auditComplianceFilings` / `#sweepMmpDeadlines`
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`; `engine/verification.ts#evaluateVerificationCheck` / `#recordVerificationOutcome` / `#verificationFieldsFor` / `#cleanAuditCreditCents`
- `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `engine/chain-audit.ts#recordChainAudit`; `engine/lifecycle-chains.ts#allDuties` / `#chainTimeCostMinutes`
- `src/farmbench/tools/registry/letters.ts#lettersToolEntries`; `engine/letters.ts#routeLetter`; `tools/registry/programs.ts#programsToolEntries`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`; `engine/state/invariants-extra.ts#assertOperationsLogState`

## Method

Traced schema/availability → dispatcher → handler → engine mutation → Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Every prior finding's exact symbol was re-opened; the command-emission gap was resolved as intentional design with a live scheduler-completion caller.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **M-38-1 — STILL OPEN. M-38-2 — STILL OPEN. L-38-4 — STILL OPEN.**
- **M-38-3 — CLOSED AS INTENTIONAL.** `executeCommand` deliberately unwired; scheduler completion files records.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only at commit `b22a8a34`. Persona params recorded in every artifact: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon (1460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.
