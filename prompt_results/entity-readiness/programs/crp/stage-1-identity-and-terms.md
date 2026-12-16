# Stage 1: Identity and terms

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `get_programs` publishes enrolled parcels, contract length band, payment month/day, annual cap and enabling tool `enroll_crp` | `src/farmbench/tools/registry/observe.ts:1369-1400` |
| Reachable | Read-only, phase `*` | `observe.ts:1307` |
| Executed | Terms from `CALIBRATED_PROGRAMS.crp`, not caller arguments | `src/farmbench/engine/calibrated-finance.ts:356-364` |
| Effective | Rental uses `crpAnnualPaymentCents` (`:416-422`) | `transfers-night.ts:422` |
| Observable | `paymentMonth: 10`, `paymentDay: crpPaymentDay()` (=275) | `observe.ts:1373-1385` |
| Settled | Not this stage | — |
| Repeatable | Constants shared by readout and Night | same |

## Trace and notes

- Band 24,500–29,000c/acre, 10–15 contract years, 5,000,000c annual cap, October payment, no commercial use without emergency (`calibrated-finance.ts:356-364`).
- `crpPaymentDay()` = `round((10-1)/12 × 365) + 1` = 275 (`calibrated-finance.ts:395-399`); `CRP_PAYMENT_DAY = 200` remains an accepted legacy alias (`:392`).
- Terms are metadata only: no contract record or expiry is persisted (F-02).
- No AGI ceiling or payment limit applies to CRP in the code path, matching the prompt's instruction.

Findings: F-02.
