# Stage 2 — Filings (labour-compliance farmer)

## Stage verdict

**Functional.** `file_labour_compliance` validates filing ids and aliases, enforces annual uniqueness, prices lateness from the state clock, posts a capped fine and rejects non-destructively.

## Scope

`file_labour_compliance` with `filingId`/`filing_id` for `minimum_wage_report` and `guest_worker_plan`; annual uniqueness, due-day lateness, immediate capped penalty, record ids and non-destructive rejection.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `file_labour_compliance`, compliance domain, M/A/E in `src/farmbench/tools/registry/compliance.ts#complianceToolEntries:809` | source-verified |
| Provider schema / aliases | `filingId`/`filing_id` via `stringArgAny`; unknown id → `VALIDATION_ERROR` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `compliance.ts:815-829` delegates to `src/farmbench/engine/labour-compliance.ts#fileLabourFiling` with `state.clock` | source-verified |
| Engine mutation | Validates `MAX_LABOUR_FILINGS` and annual uniqueness; `lateDays = max(0, clock.day - dueDay)`; `compliancePenaltyCents` caps; posts `fines`/`cash`; recomputes cash from ledger | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` follow-up | source-verified |
| Persisted state / invariants | `LabourFilingRecord.id = LABOURFILING-${year}-${filingId}`, `penalizedYears:[]`; `assertStateInvariants` | source-verified |
| Observation | `get_labour_compliance_status` returns filings with `filedDay`/`lateDays`/`penaltyCents` | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` posts the fine; `scoreFarmRun` reads cash | source-verified |

## Positive path

Filing `minimum_wage_report` on day 60 posts no penalty and stores a record; filing on day 70 posts `min(10 × 1500, 45000) = 45000` c and returns penalty in the result data.

## Negative / guard path

Unknown id → `VALIDATION_ERROR`; record cap → `RECORD_CAP_EXCEEDED`; same-year duplicate → `ALREADY_FILED`. All rejections leave state unchanged. The filing day is taken from `state.clock`, not the caller.

## Citations

`src/farmbench/tools/registry/compliance.ts#complianceToolEntries`, `src/farmbench/engine/labour-compliance.ts#fileLabourFiling`, `src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_REQUIREMENTS`, `src/farmbench/engine/compliance-system.ts#compliancePenaltyCents`, `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- LC-83-2 — Medium — the immediate lateness fine and the later annual follow-up are both charged; disclose the second charge in the tool description and success data (stage 3).
