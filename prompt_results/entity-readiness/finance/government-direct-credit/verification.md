# Verification - government direct credit

Date: 2026-12-13. Workspace: `/workspace/farmer-bench`. Source-only audit.

## What was done

- Read the design map: `lat.md/finance.md#Credit and debt`,
  `lat.md/enterprise-economics.md`, `lat.md/compliance-trade.md`,
  `lat.md/finance-night.md`, plus the shared tool docs.
- Read current source: `src/farmbench/engine/credit.ts` (decision, availability, caps,
  denial prefixes, pending check, standing and supplier-hold helpers),
  `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`,
  `src/farmbench/engine/finance.ts` (`settleDueCreditDisbursements`, `issueTermLoan`),
  `src/farmbench/engine/finance/lending-night.ts`, and
  `src/farmbench/tools/registry/finance-credit.ts` (`request_credit`,
  `record_credit_denial`, `file_lender_package`).
- Re-checked GOV-01..GOV-05.

## What was not run

- No test suite or check chain; no dispatcher probe, app run or live provider.
- No fixed-seed 365-day season.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence classes used

- **source-verified**: current `src/` reads.
- **committed-artifact**: none.
- **runtime-probed**: none (not re-probed).
- **historical**: prior GOV ids for cross-checking.

## Environment

- No Input/output (EIO) errors; all paths read successfully.
- `rg` is not installed; the built-in search and `grep` were used.

## Limits

- Source reasoning establishes the guaranteed-principal inflation and the per-loan cap; it cannot prove a dispatcher path succeeds.
- No runtime success is claimed. Economic viability is not established.
