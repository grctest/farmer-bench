# Stage 5: Night posting and once-only settlement

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | No tool posts the payment; it is a Night settlement only | `src/farmbench/engine/finance/lending-night.ts:129` |
| Reachable | `settlementSweepsNight` is in the Night composer tail and runs every Night | `finance-night.md#Lending and covenants` |
| Executed | `postFsaArcPlc` returns immediately unless `clock.day === FSA_PAYMENT_DAY` (215) | `programs.ts:1489-1490` |
| Effective | Eligibility, spot check and document closure are rechecked at settlement, not trusted from the tool reply | `programs.ts:1529-1605` |
| Observable | Per-crop payment/withheld/already-paid notices | `programs.ts:1510-1713` |
| Settled | Balanced ledger entry; `finance.cashCents` re-derived from the posted cash balance | `programs.ts:1677-1703` |
| Repeatable | `fsa_paid:<year>:<crop>` marker and independent ledger once key | `programs.ts:1508`, `:1693-1696` |

## Trace and notes

- Caller chain: `createFinanceSystem` → `settlementSweepsNight` (`lending-night.ts:106`) → `postFsaArcPlc(next, clock)` (`:129`).
- A duplicate claim is not an error: the Night emits `FSA_ALREADY_PAID` once per crop-year (`programs.ts:1508-1527`) and posts nothing.
- The single-day gate is a horizon edge: if the run's clock skips day 215 the payment is simply never posted. The shipped 365-day clock advances one day at a time, so this is a boundary note rather than a defect (recorded as Low in verification).
- `withApplications` preserves `funds` when the payment marker is appended (`programs.rs:1470-1482`).

Findings: none open.
