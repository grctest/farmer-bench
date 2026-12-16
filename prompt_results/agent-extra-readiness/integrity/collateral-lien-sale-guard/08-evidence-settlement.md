# Stage 8 — Evidence and settlement

Question: does a fixed-seed year plus the lender harnesses show blocked sales and cash-moving remedies, or are they advisory-only?

## What works

- The lender logic is deterministic over persisted markers and live NAV, so a fixed-seed run reproduces the same breaches and fees.
- The unit suites for lender/credit are committed (committed-artifact; `lat.md/tests/unit-catalog.md`).

## What is broken or missing

- The named lender harnesses were not run: the Bun runtime is not installed in this environment. The `sell_product` hole (F1) is source-verified, not probed.
- No committed artifact records a pledged-sale refusal or a covenant fee.

## Evidence

- Source-verified: `lender.ts`, sale outlet call sites. Committed-artifact: test specs.
