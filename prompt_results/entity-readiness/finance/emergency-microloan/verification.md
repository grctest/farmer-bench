# Verification - emergency microloan

Date: 2026-12-13. Workspace: `/workspace/farmer-bench`. Source-only audit.

## What was done

- Read the design map: `lat.md/finance.md#Credit and debt`, `lat.md/finance-night.md`,
  `lat.md/enterprise-economics.md`, `lat.md/scoring.md`, plus the shared tool docs.
- Read current source: `src/farmbench/engine/credit.ts` (cap, prefix, period rate/days,
  distress predicate, interest and draw helpers), `src/farmbench/engine/finance.ts`
  (`requestEmergencyMicro`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`,
  `issueTermLoan`, `accrueTermLoanInterest`, `syncDebt`),
  `src/farmbench/engine/finance/lending-night.ts` (Night wiring),
  `src/farmbench/tools/registry/finance.ts` (`request_emergency_micro`),
  `src/farmbench/engine/effects.ts` (`applyEffect('post')`), `src/farmbench/engine/scoring.ts`
  (NAV), `src/farmbench/engine/lender.ts#covenantInputsFromState`.
- Re-checked EM-01, EM-02 and EM-04.

## What was not run

- No test suite or check chain; no dispatcher probe, app run or live provider.
- No fixed-seed 365-day season.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence classes used

- **source-verified**: current `src/` reads.
- **committed-artifact**: none.
- **runtime-probed**: none (not re-probed).
- **historical**: prior EM ids for cross-checking.

## Environment

- No Input/output (EIO) errors; all paths read successfully.
- `rg` is not installed; the built-in search and `grep` were used.

## Limits

- Source reasoning establishes the zero rate, the unsynced debt counter and the per-draw cap; it cannot prove a dispatcher path succeeds.
- No runtime success is claimed. The rate is provisional and reported, not adjusted.
