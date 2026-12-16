# Stage 2 — Acreage reports

**Verdict: partially functional.** Filing is alias-complete, bounded and idempotent, but it trusts the caller's acreage at filing time.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `file_acreage_report` (`finance`, M/A/E) accepts crop/commodity/programId/cropId, `filedAcres`/`acres`, `year`/`yearIndex`; `apply_grant program_id=arc_plc` accepts `answers.filedAcres` | source-verified |
| Reachable | pass | no prerequisite; lease-only farm supported | source-verified |
| Executed | pass | handler at `registry/finance.ts:1923-2055`; `acreageReportKey`/`parseAcreageReportKey` (`programs.ts:937-975`) | source-verified |
| Effective | partial | crop normalized by `fsaCropKey`; positive acres; current-year only; same-year same-acres `ALREADY_FILED`; a different acreage replaces the prior key. No binding to planted/history evidence (AR-2) | source-verified |
| Observable | pass | returns key, filed acres/day and deadline context | source-verified |
| Settled/durable | pass | applications seam persists; deadline refusal is non-destructive | source-verified |

## Trace

- Tool/schema: `file_acreage_report` (`finance.ts:1919-2055`).
- Engine: `acreageReportKey` (937), `parseAcreageReportKey` (951), `filedAcreageFor` (1075), `acreageReportDayFor`.
- Engine mutation: applications list gets the report key, an `fsa_acreage_day:` marker and a compliance marker; prior same-crop-year keys and markers are replaced.
- Scheduler/Night: consumed by `postFsaArcPlc` on day 215.
- Persisted state: `programsState.applications`.
- Observation: filed marker surfaced by `get_fsa_payment`.
- Ledger/NAV: none at filing.
- Symbols: `FiledAcreageReport`, `COMPLIANCE_FILED_PREFIX`.

## Notes

Deadline: the day-137 report deadline applies in every phase, including the signup window when elections for the next year are allowed. Caller `yearIndex` must equal the current year. Re-filing keeps the original filed day, which prevents deadline gaming.
