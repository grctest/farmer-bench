# Stage 8 — Profit, invariants and repeatability

States source-derived economics and what was not probed.

| Claim | Evidence | Class |
|---|---|---|
| Cost/revenue stack | no enrollment fee; calibrated annual rental per parcel (`transfers-night.ts:358-360`), 25,000¢ breach fine or lease clawback | source-verified |
| Recurrence | `crp_paid:<year>` is year-scoped; `crp:<parcel>` persists until breach/unenroll | source-verified |
| Invariants | one cash debit per paid parcel-year; ledger/invariants hold | source-verified |
| Fixed-seed 365-day reconciliation | **not performed** — no dispatcher authorized; economics **not verifiable** | not verified |

**Trace (source-only):** `enroll_crp` → Night due day → calibrated payment → NAV. Technical support partial (CR-01/02/03); economics not verifiable for any seed without a probe.
**Verdict:** NOT VERIFIABLE.
