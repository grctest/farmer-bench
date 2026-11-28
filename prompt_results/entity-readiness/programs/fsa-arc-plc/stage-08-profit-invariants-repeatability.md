# Stage 8 — Profit, invariants and repeatability

States source-derived economics and what was not probed.

| Claim | Evidence | Class |
|---|---|---|
| Fee/compliance/payment stack | election → acreage/doc gates → `arcPaymentCents`/`plcPaymentCents` → `fsaNetPaymentCents` → ledger `gov_payments` (`programs.ts:1219-1395`) | source-verified |
| Recurrence across years | `fsa_paid:<year>:<crop>` key is year-scoped; election/application history persists | source-verified |
| Invariants | ledger/inventory invariants hold; payment is one cash debit per crop-year | source-verified |
| Fixed-seed 365-day reconciliation | **not performed** — no dispatcher authorized; economics **not verifiable** | not verified |

**Trace (source-only):** `apply_grant` → `file_acreage_report`/`close_program_documents` → Night day 215 → payment → NAV. Technical support partial (FA-01/02/03); economics not verifiable for any seed without a probe.
**Verdict:** NOT VERIFIABLE.
