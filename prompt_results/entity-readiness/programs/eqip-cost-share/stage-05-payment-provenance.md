# Stage 5 — Payment and provenance (`eqip`)

**Bottom line: PARTIAL (EQ-01, EQ-02).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `apply_grant` returns `paymentCents`, `dueDay`, `dueYearIndex`, `paymentBasis` (`programs.ts:566-582`). |
| Reachable | PASS | Requires `OK` decision and positive payment (`:507-519`). |
| Executed | PASS | Writes a unique `GRANT-<year>-<day>-<n>` scheduled item and a balanced `receivables`/`gov_payments` ledger entry (`:525-551`); `grantReceiptsNight` settles on the due day (`finance/transfers-night.ts:212-264`). |
| Effective | PARTIAL | Payment = `min(caller eligibleCost × 50%, acres × 4,500)` (`engine/programs.ts:447-460`) — caller cost controls the amount (EQ-02) and the per-acre cap is outside the calibrated band (EQ-01). |
| Observable | PASS | The full math is echoed, including `advertisedPaymentCents` and `paymentBasis` (`programs.ts:573-582`), but the advertised basis does not match the calibrated helper. |
| Settled | PASS | Once-only via scheduled-item removal. |
| Repeatable | NOT PROBED | — |

**Verified-correct boundary.** There is no caller-supplied rate key; the only price inputs are definition constants and the cost argument. `FUNDS_EXHAUSTED` and `RATES_PENDING`-equivalent branches are non-destructive (`programs.ts:514-519`).

Runtime **not re-probed**; no economic claim is made.
