# Stage 8 — Evidence and settlement

Question: does a fixed-seed year plus `tests/unit/engine/ledger.test.ts` show balance and immutability holding in cash and state?

## What works

- Balance is enforced on every posting by the writer itself, and the closed-tick watermark is enforced by the same writer; both are re-derived by the hub from persisted state.
- The unit and property suites for the ledger are committed (committed-artifact; `lat.md/tests/unit-core.md`, `lat.md/tests/property-core.md`), and cash reconciliation with the ledger is a separate hub check.

## What is broken or missing

- The closed-period semantics are only watermark-deep; no artifact demonstrates the year-marker versus watermark interaction. No runtime probe was possible here (Bun absent).

## Evidence

- Source-verified: `ledger.ts`; `finance-tax.ts`. Committed-artifact: ledger test specs.
