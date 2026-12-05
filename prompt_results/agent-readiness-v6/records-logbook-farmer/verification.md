# Verification - records-and-logbook farmer

## What was done

- Read the full prompt and the existing top-level `lat.md/*.md` design docs
  (`compliance-trade`, `information-programs`, `finance`, `finance-night`,
  `scoring`, `tool-catalog`, `tool-plumbing`, `tools`, and others as needed).
- Traced `TOOL_REGISTRY` -> schema export -> availability -> validation -> dispatch ->
  handler -> engine -> Night/scheduler -> observation -> ledger/NAV -> invariants.
- Grep-verified every symbol named in prompt §4 (below).
- No tests, lint, check chain, script, provider or runtime probe was run. Runtime is
  **not re-probed**; no seed/ruleset/opening scenario/horizon was executed.

## Symbol existence check (prompt §4)

| Symbol | Found at | Export |
| --- | --- | --- |
| `registry.ts#TOOL_REGISTRY` | `tools/registry.ts:584` | exported |
| `registry.ts#providerVisibleTools` | `tools/registry.ts:771` | exported |
| `registry.ts#availableToolsForState` | `tools/registry.ts:745` | exported |
| `registry.ts#exportToolSchemas` | `tools/registry.ts:837` | exported |
| `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | `tools/input-schema-fallbacks.ts:280` | exported |
| `input-schema-fallbacks.ts#fallbackArgKeysFor` | `tools/input-schema-fallbacks.ts:966` | exported |
| `tool-validation.ts#validateToolArgs` | `runner/tool-validation.ts:106` | exported |
| `registry-types.ts#normalizeToolArgKeys` | `tools/registry-types.ts:358` | exported |
| `dispatcher.ts#invokeTool` | `runner/dispatcher.ts:967` | exported |
| `records.ts#recordsToolEntries` | `tools/registry/records.ts:20` | exported |
| `operations-log.ts#fileOperationsLog` | `engine/operations-log.ts:199` | exported |
| `operations-log.ts#recordsDue` | `engine/operations-log.ts:285` | exported |
| `operations-log.ts#operationsLogCoverage` | `engine/operations-log.ts:290` | exported |
| `operations-log.ts#recordCompletedWorkOrder` | `engine/operations-log.ts:153` | exported; live caller `engine/scheduler/index.ts:2269` |
| `operations-log.ts#withAutoRecordedWorkOrders` | `engine/operations-log.ts:142` | exported; live caller `tools/registry/scheduler.ts:1100` |
| `scheduler.ts#schedulerToolEntries` | `tools/registry/scheduler.ts:184` | exported |
| `commands.ts#executeCommand` | `engine/commands.ts:69` | exported; intentionally unwired (`@intentional-unwired`) |
| `compliance.ts#complianceToolEntries` | `tools/registry/compliance.ts:459` | exported |
| `compliance-system.ts#evaluateComplianceFiling` | `engine/compliance-system.ts:181` | exported |
| `compliance.ts#sweepComplianceFilings` | `engine/compliance.ts:247` | exported |
| `compliance.ts#auditComplianceFilings` | `engine/compliance.ts:409` | exported |
| `compliance.ts#sweepMmpDeadlines` | `engine/compliance.ts:559` | exported |
| `verification.ts#evaluateVerificationCheck` | `engine/verification.ts:264` | exported |
| `verification.ts#recordVerificationOutcome` | `engine/verification.ts:757` | exported |
| `verification.ts#verificationFieldsFor` | `engine/verification.ts:846` | exported |
| `foundation.ts#foundationToolEntries` | `tools/registry/foundation.ts:1221` | exported |
| `chain-audit.ts#recordChainAudit` | `engine/chain-audit.ts:115` | exported |
| `lifecycle-chains.ts#allDuties` | `engine/lifecycle-chains.ts:436` | exported |
| `lifecycle-chains.ts#chainTimeCostMinutes` | `engine/lifecycle-chains.ts:481` | exported |
| `letters.ts#lettersToolEntries` | `tools/registry/letters.ts:37` | exported |
| `letters.ts#routeLetter` | `engine/letters.ts:371` | exported |
| `programs.ts#programsToolEntries` | `tools/registry/programs.ts:282` | exported |
| `observe.ts#buildObservation` | `engine/observe.ts:2965` | exported |
| `ledger.ts#postLedgerEntry` | `engine/ledger.ts:147` | exported |
| `scoring.ts#scoreFarmRun` | `engine/scoring.ts:1033` | exported |
| `verification.ts#cleanAuditCreditCents` | `engine/verification.ts:916` | exported |
| `invariants.ts#assertStateInvariants` | `engine/state/invariants.ts:118` | exported |
| `invariants-extra.ts#assertOperationsLogState` | `engine/state/invariants-extra.ts:1866` | exported; called at `invariants.ts:150` |

No named symbol from prompt §4 is missing.

## What this audit can establish

- Source-verified defects: FS38-H1, FS38-M1..M5, FS38-L1.
- Source-verified working seams: log filing/retention/invariants, machine
  completion logging, verification evidence binding and missing-record pricing,
  clean-audit credit settlement, MMP sweeps, mail routing to real effects, program
  document closure.
- It cannot establish that a 365-day documented season succeeds or is profitable.
  That needs a fixed-seed run with recorded seed, ruleset, opening scenario and
  horizon.

## Confidence and limits

- High confidence in the call graph and symbol existence (current source).
- Medium confidence in economic conclusions: arithmetic from published constants,
  not a run.
- The implementation map named by the prompt is partially absent (FS38-L1).
