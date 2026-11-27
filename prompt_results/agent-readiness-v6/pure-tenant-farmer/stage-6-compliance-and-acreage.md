# Stage 6 — Compliance and acreage

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`file_acreage_report`, `apply_grant`, `close_program_documents`, and `get_fsa_payment`: crop-year/crop/filed-acre keys, deadlines, spot checks against planted history, stacking, and payment settlement.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/programs.ts#programsToolEntries`, `src/farmbench/tools/registry/finance.ts#financeToolEntries` | filing tools registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `acres`, `filedAcres/filed_acres`, `crop`, `year/yearIndex` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed validation |
| Handler | program/finance invokes | route to engine functions |
| Engine mutation | `src/farmbench/engine/programs.ts#acreageReportKey`, `#acreageSpotCheck`, `#postFsaArcPlc` | filed-acre key and spot check |
| Scheduler / Night caller | Night program payment pass | FSA payments on published dates |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | filed acres bounded |
| Observation | `get_fsa_payment` | payment/spot-check notice visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | payment posts cash once |

## Positive path

`acreageReportKey` is derived from crop-year/crop/filed-acres, not caller labels; `acreageSpotCheck` compares filed acres to planted history on the payment day. `apply_grant`/`close_program_documents` satisfy program prerequisites; payments post via the program pass.

## Negative / guard path

A harvested or mismatched crop fails the spot check with `FSA_SPOT_CHECK_FAILED` instead of paying. Late/missing documents block payment without corrupting state.

## Findings

No stage-specific finding.
