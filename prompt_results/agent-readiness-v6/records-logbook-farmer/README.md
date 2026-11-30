# Records-and-logbook farmer — agent readiness v6 (re-run)

**Re-run metadata:** Re-audited 2026-11-29 from direct reads of current source at HEAD `b170effb` (2026-11-28 21:23 UTC); prior v6 snapshot `b22a8a34`. `operations-log.ts` and its callers were re-opened in current owners; `commands.ts` remains intentionally unwired. Prior text is **historical** only.

## Overall verdict: Partially functional

Technical support (**source-verified**): `file_log_entry`, compliance filings, chain audits, verification checks, mail routing and document closure are wired through the public tool surface; scheduler completion backfills records. Two Medium defects remain in the generic recordkeeping path: `allDueRecords` can be satisfied by an unrelated entry with matching action/target (no `workOrderId`), and bounded 120-entry retention is paired with an unbounded coverage denominator, so coverage decays for a diligent late-season agent.

Economic viability: **Not verifiable from source alone**; no fixed-seed persona run (no probe authorization).

## Persona parameters and evidence policy

- Seed `--seed 1` recorded, **not executed**; ruleset `standard`; default opening; 365-day horizon (1,460 ticks).
- Evidence: **source-verified**, **committed-artifact**, **historical**; **no runtime-probed** claim (no dispatcher probe, `bun test`, check chain, script or live provider).

## Scope
Evidence-first recordkeeper: file every recordable action, close coverage gaps, pass inspections/audits/verification on evidence. Production depth and premiums out of scope.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 (M-38-1, M-38-2) |
| Low | 1 (L-38-4) |
| Economic (not verifiable) | 1 (E-38-1) |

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

1. **M-38-1 (Medium)** — `allDueRecords` (`operations-log.ts:229-232`) matches on action+target only, never `entry.workOrderId`.
2. **M-38-2 (Medium)** — `MAX_OPERATIONS_LOG_ENTRIES=120` (`:14,79`) vs. unbounded completed-order denominator in `operationsLogCoverage` (`:250-262`).
3. **L-38-4 (Low)** — `fileOperationsLog` silently truncates notes to 200 chars (`:201`) with no flag/count.

## Now-fixed / resolved item
- **M-38-3 — CLOSED AS INTENTIONAL.** `commands.ts:1-4` marks `executeCommand` `@intentional-unwired`; `recordCompletedWorkOrder` has live callers (`scheduler/index.ts:2090`, `withAutoRecordedWorkOrders` via `registry/scheduler.ts:1023`). **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 2, Low 1 open finding(s). Resolved: M-38-3 — unwired executeCommand (reclassified intentional). No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
