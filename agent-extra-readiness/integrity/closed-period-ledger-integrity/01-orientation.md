# Stage 1 — Orientation

## Question

Does an agent see the ledger accounts, trial balance, and any closed-period marker through the public observation and tool surface?

## Intended contract (docs)

`lat.md/finance.md#Ledger` (lines 7–11) promises a fixed chart of accounts, a balanced posting contract, statements derived from the same postings, and states that `closePeriod` plus `trialBalanceCents` "verify a closed period." `lat.md/invariants.md#Invariant hub` (lines 7–11) says the hub checks ledger cash against `finance.cashCents` and term loans, and that invariants run on every validated tick and persisted read. `lat.md/tools.md#Observations` (lines 19–24) says `buildObservation` publishes postings and the previous-day result. `lat.md/tool-catalog.md#Money and risk` (lines 19–23) points to `financeToolEntries` for money reads.

## What works

- `CHART_OF_ACCOUNTS` (`src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS:53-108`) is a live, fixed 48-account chart; the `--seed 1` probe found `ledgerAccountCount: 48` and exactly one opening posting at run creation.
- The observation does publish a posting slice: `src/farmbench/engine/observe.ts#buildObservation:1040-1057` builds `activity.postings` from `state.ledger.postings` and attaches it at line 1342. Each `DayPostingObservation` carries `id`, `memo`, `phase`, `tick`, `entries` (`observe.ts:347-354`), confirmed by the probe's `activityPostingsShape`.
- `get_financial_report` is live (`src/farmbench/tools/registry/observe.ts#financialReportTool:134`, registered at `:510-520`) and returned `code: OK` with `window`, `revenueCents`, `expensesCents`, `netCents`, `byAccount`.

## What is broken or missing for an AI agent

- **No trial balance in the view.** Probe: `observationMentionsTrialBalance: false` on both the fresh `--seed 1` observation and the year-end observation; the 32-key observation and the 5-key `get_financial_report` payload contain no per-account balance table.
- **No closed-period marker anywhere.** Probe: `observationMentionsClosedPeriod: false`; `get_financial_report.hasClosedPeriod: false`; `ledgerStateKeys: ["accounts","postings"]` at open, after close, and after the 1460-tick season — `LedgerState` (`ledger.ts:47-51`) has no period field.
- **No ledger-facing tool.** The registry has 408 tools with no duplicate names, but the only `ledger|trial|balance|period|close|credit` matches are `request_credit`, `record_credit_denial`, `get_credit_status`, `close_program_documents`, `close_position`, `run_strip_trial`, `get_trial_results`, `get_strip_trials`, `verify_ecosystem_credits`, `settle_ecosystem_credits` — none is an accounting read.
- **`get_credit_status` is a credit oracle, not a ledger status.** Its handler (`src/farmbench/tools/registry/finance.ts:937-965`) returns `creditDecision(...)`; probe `dataSample: {approved:true, product:'operating_line', amountCents:100000, lagDays:1}`.
- The `activity.postings` slice is current-day only (`observe.ts:1041-1047`), so an agent cannot audit a post-close mutation recorded on a different day from its current view.

## Fix

1. Add a `ledger` view to `src/farmbench/engine/observe.ts#buildObservation:667` carrying `trialBalanceCents(state.ledger)`, the `balanceSheetCents` balanced flag, `closedThroughDay`, and the id/memo of the last close posting.
2. Add a read-only `get_ledger_status` / `get_trial_balance` tool to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, so a native tool-caller can request the same data.
3. Correct `lat.md/finance.md#Ledger` to distinguish the implemented balance contract from the unimplemented period-close contract (see [findings-and-fixes.md](findings-and-fixes.md), F1–F3).

## Evidence citations

`src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS:53-108`, `#LedgerState:47-51`; `src/farmbench/engine/observe.ts#buildObservation:667`, `#DayPostingObservation:347-354`, postings build `:1040-1057`, activity `:1341-1345`; `src/farmbench/tools/registry/finance.ts:937-965`; `src/farmbench/tools/registry/observe.ts#financialReportTool:134`; `--seed 1` probe fields `orientation`, `toolSurface`.
