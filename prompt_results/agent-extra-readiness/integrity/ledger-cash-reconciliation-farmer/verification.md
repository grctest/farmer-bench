# Verification and method

## Scope

- Project: `/workspace/farmer-bench` (FarmBench), current `realism_v1` tree.
- Lens: ledger cash equals `finance.cashCents` after any posting.
- Fixed setup for any cited probe: `--seed 1`, 365-day season, public tool surface.

## What was done

- Read `README.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/validity.md`, `lat.md/invariants.md`, `lat.md/state-model.md` and `lat.md/error-model.md`.
- Traced `postLedgerEntry`, `assertLedgerBalanced`, `accountBalanceCents`, `assertLedger`/`assertFinance`, the dispatcher commit, the tick cadence, the batch path, and the deferred-pay / processing-receivable / term-loan settlement paths.
- Re-verified every finding at its cited source location.

## Evidence classes

- **source-verified** - file/symbol pair plus live-caller chain, proven by reading the code. Used for every finding.
- **fixed-seed dispatcher probe** - the prompt's alternative evidence class. Not used: the overnight re-run rules forbid the app, dispatcher probes and the full test suite.

## Not probed (environment restriction, not a source finding)

- No `--seed 1` dispatcher run, no 365-day execution, no test suite, no model provider. Runtime is marked **not re-probed**.
- No EIO/mount errors occurred in this target folder; no path was skipped.

## Reading limits

- Focus docs were read in full. Large source files were read at the cited ranges only.
