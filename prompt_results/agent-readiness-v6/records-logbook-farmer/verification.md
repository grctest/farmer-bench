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
