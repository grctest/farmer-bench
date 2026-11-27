# Records-and-logbook farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, or runtime probe was executed.

## Technical support (source-verified)

Source-verified: `get_records_status`, `file_log_entry`, `file_report`, `verify_field`, `record_chain_audit`, `manage_mail` and program-status reads are registered and reach real handlers; operations-log entries are bounded and dated with unique ids, compliance penalties sweep nightly, verification emits `missing_record` findings with priced rework, and `cleanAuditCreditCents` reaches `stewardshipSignals` in the score. Gaps: the ordinary scheduler completion path never auto-files (`recordCompletedWorkOrder` and `executeCommand` have no callers), `file_log_entry` accepts an arbitrary action string that verification consumes as evidence, and two of four mail required actions have no dispatched engine effect. Technical support is partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed; avoided penalties, audit credit, rework and filing-fee effects on NAV are unmeasured. The published reference is a committed artifact for the scripted driver.

## Scope

The evidence-first recordkeeper persona: filing operations-log entries, closing coverage gaps, meeting filing deadlines, passing chain audits and verification, and routing mail, traced over a 365-day `standard` horizon. Production depth, certification premiums and market prices are out of scope. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; all non-test design and implementation-map docs plus README/CHANGELOG read; traced registry assembly, schema export/validation, dispatcher gating, handlers, engine mutation, Night compliance passes, observation, ledger/NAV and invariants. Searched all callers of the auto-record and evidence helpers. Prior audit reports were not used as authority. Labels: **source-verified**, **committed-artifact**, **historical**; nothing is **runtime-probed**.

## Severity counts

Critical 0; High 0; Medium 3; Low 0. Re-check live source because a concurrent remediation wave may have closed a mapped item.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Filing | [stage-2-filing.md](stage-2-filing.md) | Partially functional |
| 3 | Gap closure | [stage-3-gap-closure.md](stage-3-gap-closure.md) | Not functional for automatic backfill |
| 4 | Filings | [stage-4-filings.md](stage-4-filings.md) | Partially functional |
| 5 | Verification | [stage-5-verification.md](stage-5-verification.md) | Partially functional |
| 6 | Mail and documents | [stage-6-mail-and-documents.md](stage-6-mail-and-documents.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues


- **M-38-1 (Medium):** `recordCompletedWorkOrder` and `executeCommand` have no live callers; only `verify_field` backfills entries via `withAutoRecordedWorkOrders`, so ordinary completed work leaves coverage gaps.
- **M-38-2 (Medium):** `file_log_entry` accepts any action string and marks it `filedByAgent:true`; `evaluateVerificationCheck` consumes only action strings, so an agent can satisfy `missing_record:<action>` without doing the work.
- **M-38-3 (Medium):** `letterDispatcher` implements only `test_forage` and `consult_union_rep`; routing a letter whose required action is `file_log_entry` or `schedule_delivery` records intent but produces no engine effect.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
