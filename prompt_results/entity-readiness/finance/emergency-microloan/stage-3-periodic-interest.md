# Stage 3 — Periodic interest (emergency microloan)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Once per 10-day period | `accrueEmergencyMicroInterest` compares absolute day with `microInterestChargedThroughDay + EMERGENCY_MICRO_PERIOD_DAYS` | Pass |
| Night caller | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` | Pass |
| No caller rate | Rate is the constant `EMERGENCY_MICRO_PERIOD_PCT` | Pass |
| Published rate disclosed | Draw response and `emergencyMicroCreditObservation` publish period pct/days and annual equivalent (prompt EM-02 resolved) | Pass |
| Flat charge | `emergencyMicroLoanInterestCents(loan.balanceCents, 1)` charges 8% of the **balance including prior charges**, so each period compounds | **Gap (EM-D)** |
| Zero annual bps on the row | `TermLoanState.annualInterestBps` is 0 while the effective annual equivalent is ~292% | **Gap (EM-A)** |

Findings **EM-D** (Medium): a flat published charge should apply to the drawn principal; compounding on unpaid charges exceeds the advertised term. Fix: charge `principalCents` (or publish that the charge compounds). Positive regression: two periods on a 100,000c principal charge 8,000c each. Negative regression: an unpaid charge never becomes a base for a further charge. **EM-A** (Low): stamp a display rate (or the equivalent bps) on the row while keeping the periodic-charge authority separate.
