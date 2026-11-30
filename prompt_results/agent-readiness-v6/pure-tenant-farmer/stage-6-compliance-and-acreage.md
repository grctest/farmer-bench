# Stage 6 — Compliance and acreage

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`file_acreage_report`, `apply_grant`, `close_program_documents`, `get_fsa_payment`; crop-year/crop/filed-acre keys, deadlines, spot checks against planted history, stacking and payment settlement.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Program/finance tools registered once with real actions. | `src/farmbench/tools/registry/programs.ts#programsToolEntries`; `finance.ts#financeToolEntries` | source-verified | Pass |
| Reachable | Acreage filing requires crop-year/crop/filed-acre evidence; deadlines enforced. | `engine/programs.ts#acreageReportKey` / `#evaluateExtendedProgram` | source-verified | Pass |
| Executed | Handlers file reports/grants and project payments from state. | `programs.ts`; `disaster-aid.ts#evaluateDisasterAid` | source-verified | Pass |
| Effective | `acreageSpotCheck` derives from planted history, not caller labels. | `programs.ts#acreageSpotCheck` | source-verified | Pass |
| Observable / recoverable | Payment dates and enabling tools disclosed. | `engine/observe.ts#buildObservation`; `observe-alerts.ts#noticeEnablingTool` | source-verified | Pass |
| Settled / durable | Grant/FSA receivables posted once; documents keyed and deduped. | `ledger.ts#postLedgerEntry`; `programs.ts#acreageReportKey` | source-verified | Pass |
| Repeatable / economical | Second filing cycle structurally available; payment economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** four named tools.
- **Registration / availability predicate:** crop-year/crop/acres and deadlines.
- **Handler:** filings/grants/projections from persisted state.
- **Engine mutation:** program records and receivables persisted.
- **Scheduler / Night caller:** `insuranceSettlementNight`/finance Night passes settle payments.
- **Persisted state / invariants:** dedupe keys and document closure checked.
- **Observation / alert:** deadline notices.
- **Ledger / NAV / settlement:** payment posted once; receivable in NAV.

## Positive path

File acreage from planted leased acres; assert spot check passes and payment settles on date.

## Negative / guard path

File acres not planted; assert spot-check failure with no payment.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
