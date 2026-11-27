# Records-and-logbook farmer — agent readiness v6 (current-source re-audit)

**Overall verdict: Partially functional** — technical support partial; persona economics **not verifiable** from source.

## Run context recorded for all evidence

No dispatcher run, `bun test`, check chain, CLI command, script, or live model provider was executed. No `seed`, `rulesetId`, or opening-scenario id was recorded because no probe was run; horizon is the nominal 365-day `standard` season. Claims are **source-verified**, **committed-artifact**, or **historical**; nothing is **runtime-probed**.

## Technical support (source-verified)

The recordkeeping loop is live in current source. `file_log_entry` reaches `engine/operations-log.ts#fileOperationsLog` with 1-64 char action validation, bounded retention and suffix-based id deduplication. Both backfill paths are wired: `engine/scheduler/index.ts:2077` calls `recordCompletedWorkOrder` on completion, and `tools/registry/scheduler.ts:1016` calls `withAutoRecordedWorkOrders` (the `verify_field` path). `file_operations_log`, `recordsDue` and `operationsLogCoverage` are called by `tools/registry/records.ts:40,69,71`; `operationsLogAlerts` is merged into observation (`observe-views.ts:2873`); `loggedActionsFor` feeds verification and chain audit; `operationsLogCoverage` feeds verification readiness and scoring. Compliance filings (`sweepComplianceFilings`, `auditComplianceFilings`, `sweepMmpDeadlines`) are called by `finance/lending-night.ts`; `routeLetter` and the verification/chain-audit tools are wired. Support is partial because coverage evidence identity is coarse and retention can create a false gap.

## Economic viability (not verifiable from source)

No fixed-seed persona run; the published reference is a **committed-artifact** for the scripted driver only. Avoided penalties and audit credit are source mechanisms, not measured profit.

## Severity counts

Critical 0 · High 0 · Medium 4 · Low 1

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Filing | [stage-2-filing.md](stage-2-filing.md) | Partially functional |
| 3 | Gap closure | [stage-3-gap-closure.md](stage-3-gap-closure.md) | Partially functional |
| 4 | Filings | [stage-4-filings.md](stage-4-filings.md) | Fully functional (technical) |
| 5 | Verification | [stage-5-verification.md](stage-5-verification.md) | Partially functional |
| 6 | Mail and documents | [stage-6-mail-and-documents.md](stage-6-mail-and-documents.md) | Fully functional (technical) |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **M-38-1:** `allDueRecords` clears a due record by `action` + `targetId`, not by `workOrderId`, so one generic entry can cover multiple completed orders.
- **M-38-2:** `MAX_OPERATIONS_LOG_ENTRIES=120` drops old entries while the coverage denominator still counts all completed orders, creating a false coverage gap late in a long season.
- **M-38-3:** `executeCommand` is intentionally unwired, so command/planning emissions never auto-file evidence.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
