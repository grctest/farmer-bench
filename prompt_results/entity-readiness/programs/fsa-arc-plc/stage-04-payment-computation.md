# Stage 4 — Payment computation

Verifies integer-cent payment from persisted base acres with no caller-provided payment.

| Claim | Evidence | Class |
|---|---|---|
| ARC formula | `engine/programs.ts#arcPaymentCents:241-261`: 86% guarantee, 10% cap, 85% base factor, payment limit, `Math.round` cents | source-verified |
| PLC formula | `#plcPaymentCents:212-230`: reference−effective price × yield × 85%, capped | source-verified |
| State-derived inputs | base acres `state.programs.baseAcres`, APH, market spot, arc benchmark funds (`programs.ts:1239-1345`) | source-verified |
| Benchmark validation | `validateArcBenchmarkAgainstState:1096-1120`, `ARC_OLYMPIC_MIN_YEARS=3:1018`; invalid history blocks payment (`:1322-1338`) | source-verified |
| No caller payment argument | `apply_grant` schema admits election/crop/filedAcres only (`programs.ts:585-770`) | source-verified |

**Trace:** persisted election → base acres + APH + market price + benchmark → `arcPaymentCents`/`plcPaymentCents` → `fsaNetPaymentCents` → ledger.
**Verdict:** PASS.
