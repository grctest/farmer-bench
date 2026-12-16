# Stage 7 — Tools

Question: do the `src/farmbench/tools/registry/finance.ts` finance tools expose the co-op actions to
the dispatcher?

## What works

- **source-verified** `financeToolEntries` registers the co-op surface:
  - `get_coop_equity` (`finance.ts:2075-2110`), read-only;
  - `coop_capital_call` (`:2212-2320`), settle or defer a scheduled call, with caller pct/date echoed as ignored;
  - `schedule_coop_capital_call` (`:2376-...`), create a call item;
  - `record_coop_failure` (`:2486-2520`), write the failure marker.
- **source-verified** The entries are part of the finance tool grid consumed by the dispatcher.
- **source-verified** `coop_capital_call` refuses when no scheduled call exists and names
  `schedule_coop_capital_call` as the enabling tool (`finance.ts:2250-2260`).

## What is missing for an agent

- **source-verified** There is no tool to read the patronage accrual or the distribution history (`cashPatronageCents`, `patronizedBushels`, `lastPatronageYearIndex`) except through raw state or the equity readout.
- **source-verified** `record_coop_failure` lets an agent declare a co-op failure by fiat; the tool validates the co-op exists but the economic event is caller-initiated.

Fix: add a `get_coop_status` action (delivered/patronized bushels, split, failure state) and document when `record_coop_failure` is legitimate.
