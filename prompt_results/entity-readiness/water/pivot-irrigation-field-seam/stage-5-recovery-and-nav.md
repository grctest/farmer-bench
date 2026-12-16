# Stage 5 — Recovery and NAV (pivot seam)

Verdict: **Partially functional** [source-verified].

- A failed pass is visible with enabling tools (`WATER_REJECTION_SENTENCES`, `assertIrrigationOrderGates`) and `water-operations.ts#applyReplantFieldCompletion` provides the failed-pass completion path (prompt SF-01 addressed).
- Rights and events persist across the tick and year boundary; water-right/pivot effects feed the field and NAV through the ledger.
- **SEAM-03 (Medium)**: the pivot improvement itself has no NAV value; only its yield effect and cash cost exist, so serviced capital is invisible in net worth.
- Trace: `applyReplantFieldCompletion`, `scoring.ts#computeNav`.
