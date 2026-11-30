# Gate 07 — Recoverable at real cost

The advertised enabling action is callable with its schema, bounded, and charged once with real state change.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Tool callable | enabling action dispatched live | src/farmbench/runner/dispatcher.ts#invokeTool |
| Schema match | advertised args validate | src/farmbench/runner/tool-validation.ts#validateToolArgs |
| Availability | state predicate gates correctly | src/farmbench/tools/registry.ts#availableToolsForState |
| Bounded effect | engine mutation bounded | src/farmbench/engine/machinery.ts#repairMachine |
| Charged once | ledger posts recovery once | src/farmbench/engine/ledger.ts#postLedgerEntry |
| Dedup guard | duplicate completion blocked | src/farmbench/engine/finance.ts#isCustomWorkSettled |
| Rejection retry | domain refusal stays retryable | src/farmbench/tools/tool-codes.ts#isDomainRejectionCode |
| Required codes | result codes enforced | src/farmbench/tools/tool-codes.ts#requireToolResultCode |
| No dead hint | disabled tool leaves no hint | src/farmbench/engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled |
| NAV effect | recovery nets in NAV once | src/farmbench/engine/scoring.ts#computeNav |

Verdict: Pass

Evidence class: source-verified
