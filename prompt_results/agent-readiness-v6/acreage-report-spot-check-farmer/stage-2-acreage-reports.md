# Stage 2 — Acreage reports — acreage-report spot-check

## Stage verdict

Partially functional.

## Scope

`file_acreage_report` accepts crop/commodity, `filedAcres`/`acres` and year aliases; `apply_grant program_id=arc_plc` can record `answers.filedAcres`; trace crop normalization, positive-acre validation, idempotent re-filing, replacement keys, deadline enforcement and binding to planted/history evidence.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `file_acreage_report` `programsToolEntries`; `apply_grant` M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `crop`/`commodity`, `filedAcres`/`acres`, `year` aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`; deadline `FSA_ACREAGE_REPORT_DEADLINE_DAY = 137` (`programs.ts:112`) | Enforced | source-verified |
| Handler | `programs.ts:640-679` builds key via `acreageReportKey` `:682` | Real handler | source-verified |
| Engine mutation | `parseAcreageReportKey`/`filedAcreageFor`; keyed application stored | Mutates | source-verified |
| Scheduler / Night caller | Night payment pass reads stored report | Runs | source-verified |
| Persisted state / invariants | program application keys; `assertStateInvariants` | Guarded | source-verified |
| Observation | `get_fsa_payment` readout of filed acres | Observable | source-verified |
| Ledger / NAV / scoring | payment releases cash on the payment day | Settled | source-verified |

## Positive path

`acreageReportKey` (`programs.ts:682`) and `parseAcreageReportKey` (`:696`) provide idempotent replacement by crop/year; `filedAcreageFor` (`:717`) binds the filed value to state, and the deadline check blocks late filing (`programs.ts:587`, `:679`).

## Negative / guard path

`recordArcBenchmark` (`programs.ts:1033`) now validates reference yields when a `referenceYieldBuPerAcre` is passed, but the public handler (`finance-filings.ts:247-253`) supplies only crop/yields/price/year, so the cross-check against APH/field history is never applied. A caller can file an unverifiable benchmark.

## Exact citations

- `src/farmbench/engine/programs.ts#acreageReportKey` (`:682`)
- `src/farmbench/engine/programs.ts#parseAcreageReportKey` (`:696`)
- `src/farmbench/engine/programs.ts#filedAcreageFor` (`:717`)
- `src/farmbench/engine/programs.ts#recordArcBenchmark` (`:1033`)
- `src/farmbench/tools/registry/finance-filings.ts` (`:247`)
- `src/farmbench/tools/registry/programs.ts` (`:640`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| AR-01 | Medium | ARC benchmark handler does not pass state-derived reference yield; cross-check unwired. |
