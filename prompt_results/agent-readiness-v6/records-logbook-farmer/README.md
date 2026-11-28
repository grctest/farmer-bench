# Records-and-logbook farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were dated 2026-11-27 (committed at `265dcc16`); every claimed gap was re-verified by direct reads after `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: filing, coverage alerts, filings/deadlines, verification, mail routing and chain audit are source-supported. Three defects remain: coverage can be satisfied by one generic entry per action/target (M-38-1), the 120-entry retention cap outruns the unbounded coverage denominator (M-38-2), and truncation of note/action is undisclosed (L-38-4). The previously flagged `executeCommand` gap is **closed as intentional** — it is documented `@intentional-unwired`, and `recordCompletedWorkOrder` has a live scheduler caller.

Economic viability: **Not verifiable from source alone.** No fixed-seed persona run was executed.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- RulesetId: `standard`; livestock detail: `herd`; opening scenario id: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Scope

Evidence-first recordkeeper: file log entries, close coverage gaps, meet filing deadlines, keep chain audits and spot checks clean. No production/price-depth audit.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |
| Economic (not verifiable) | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Filing | Partially functional | [stage-2-filing.md](stage-2-filing.md) |
| 3 | Gap closure | Partially functional | [stage-3-gap-closure.md](stage-3-gap-closure.md) |
| 4 | Filings | Fully functional by source | [stage-4-filings.md](stage-4-filings.md) |
| 5 | Verification | Fully functional by source | [stage-5-verification.md](stage-5-verification.md) |
| 6 | Mail and documents | Fully functional by source | [stage-6-mail-and-documents.md](stage-6-mail-and-documents.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. M-38-1 (**Medium**) — `allDueRecords` (`operations-log.ts:229-232`) treats any entry with matching `action`+`targetId` as satisfying a completed work order; `workOrderId` is ignored.
2. M-38-2 (**Medium**) — `appendOperationsLogEntry` keeps only the last 120 entries (`:79`) while `operationsLogCoverage` (`:250-262`) and `allDueRecords` iterate every completed work order with no age bound.
3. L-38-4 (**Low**) — `fileOperationsLog` truncates `note` to 200 chars (`:201`) and caps `action` at 64 (`:181`) without echoing truncation.

## Now-fixed / re-verified fixed items

- **M-38-3 — CLOSED AS INTENTIONAL (re-verified).** `commands.ts#executeCommand` is explicitly `@intentional-unwired`; `operations-log.ts#recordCompletedWorkOrder` has a live caller at `scheduler/index.ts:2077`. Not a defect; no auto-logging from arbitrary commands by design. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
