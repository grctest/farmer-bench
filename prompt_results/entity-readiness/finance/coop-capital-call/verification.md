# Verification - co-op capital call and default

Date: 2026-12-13. Workspace: `/workspace/farmer-bench`. Source-only audit.

## What was done

- Read the design map: `lat.md/community-welfare.md`, `lat.md/finance.md`,
  `lat.md/marketing-channels.md`, `lat.md/finance-night.md`, plus the shared tool docs.
- Read current source: `src/farmbench/engine/coop.ts` (call pct, deferral cap, default
  constants), `src/farmbench/engine/coop-system.ts` (`coopCapitalCallTerms`,
  `scheduleEngineCoopCapitalCall`, `settleDueCoopCapitalCalls`, `settleOverdueCoopCalls`,
  `applyCoopCallDefault`, `coopCallDebtKey`, `coopDefaultExposure`,
  `scheduleEngineCoopFailure`, `writeDownCoopFailure`),
  `src/farmbench/engine/finance/lending-night.ts` (Night order),
  `src/farmbench/tools/registry/finance.ts` (`coop_capital_call`,
  `schedule_coop_capital_call`, `pay_coop_call`),
  `src/farmbench/engine/state/invariants.ts` (scheduled id uniqueness).
- Re-checked COOP-01..COOP-05.

## What was not run

- No test suite or check chain; no dispatcher probe, app run or live provider.
- No fixed-seed 365-day season.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence classes used

- **source-verified**: current `src/` reads.
- **committed-artifact**: none.
- **runtime-probed**: none (not re-probed).
- **historical**: prior COOP ids for cross-checking.

## Environment

- No Input/output (EIO) errors; all paths read successfully.
- `rg` is not installed; the built-in search and `grep` were used.

## Limits

- Source reasoning establishes the guard-key mismatch and the year-scoped debt; it cannot prove a dispatcher path succeeds.
- No runtime success is claimed. Economic viability is not established.
