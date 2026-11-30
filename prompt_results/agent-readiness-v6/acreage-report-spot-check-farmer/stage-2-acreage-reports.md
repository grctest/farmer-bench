# Stage 2: acreage reports (acreage-report spot-check, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `file_acreage_report`, `apply_grant(arc_plc)` with `answers.filedAcres` | `tools/registry/finance.ts:1311`, `tools/registry/programs.ts` | M/A/E | source-verified |
| Executed | `acreageReportKey`, `parseAcreageReportKey`, `filedAcreageFor` | `engine/programs.ts` | positive-acre/year validation, idempotent re-filing, replacement key | source-verified |
| Reachable | deadline | `finance.ts:1348-1358` checks `FSA_ACREAGE_REPORT_DEADLINE_DAY` (137) | `DEADLINE_PASSED` | source-verified |
| Observable (gap) | filing-time verdict | `finance.ts:1398-1415` returns `OK` with crop/filedAcres/year/key/deadline/filedDay — no `previewVerdict` | A-03 | source-verified |

## Trace

`file_acreage_report` validates crop, positive `filedAcres`/`acres` and safe-integer year, enforces the day-137 deadline, deduplicates with `ALREADY_FILED`, and writes a replacement key plus a filed-day key to `programsState.applications`. `apply_grant` can also record `answers.filedAcres`. Filed acres are caller-supplied and checked against state only at payment (by design, "free will with fines"). The filing tool returns no variance preview — A-03 (Medium) — though `get_fsa_payment` now exposes `acreageSpotCheck` (`finance.ts:1287`) as a separate read. No program-specific invariant guards duplicate keys (A-02).

Finding link: [A-03](../findings-and-fixes.md#a-03--acreage-filed-acres-are-caller-supplied-at-filing-and-only-checked-against-state-at-payment).

## Renewal (current source)

Renewed 2026-11-30: A-03 open — `file_acreage_report` returns no `previewVerdict`; preview only via `get_fsa_payment`. Current symbols: `FSA_ENROLMENT_DEADLINE_DAY`, `fsaSignupOpen`, `fsaElectionDayFor`, `fsaPaymentReadout#acreageSpotCheck`, `programDocumentClosure`, `programStackingConflict`, `fsaReceivableValuation`. Historical stage analysis above is retained.
