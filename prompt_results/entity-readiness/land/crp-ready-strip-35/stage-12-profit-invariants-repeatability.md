# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day year on the CRP strip be reconciled (purchase or rent, closing, tile, CRP rental, sale or renewal) and repeated with invariants holding?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | **Not verifiable** | source-only |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| CRP rental paid by Night | `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` | source-verified | confirmed |
| Payment day | `#crpPaymentDay`, `#CRP_PAYMENT_DAY` (200) | source-verified | confirmed |
| Rate band and cap | `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_PROGRAMS.crp` (24,500-29,000¢/ac, 5,000,000¢ cap), `#crpAnnualPaymentCents` | source-verified | confirmed |
| Paid once per year | `#crpPaidForYear` guard | source-verified | confirmed |
| Breach withholds and fines | `crpCoverCashCropBreached`, 25,000¢ fine or lease clawback | source-verified | confirmed |
| Leased parcel needs active conservation lease | `crpRentalNight` activeLease check | source-verified | confirmed |
| Enrolment requires acreage report | `enroll_crp` (registry/leases.ts ~2200-2225) | source-verified | confirmed |
| Enrolment requires held parcel | `enroll_crp` | source-verified | confirmed |
| CRP bucket in NAV | programs/NAV bucket | source-verified | confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | confirmed |

## Reconciliation sketch (source-derived)

- Buy: 6,300,000¢ + 126,000¢ closing.
- CRP: ~26,750¢/ac × 35 = 936,250¢/yr, paid once on the October sweep while cover is maintained.
- Alternative: farm the 35 ac for crop revenue (C ground, lower yields).
- Sale: revalued quote − closing; CRP must be unenrolled/released.
- Net depends on the crop alternative, which no run measured.

## Gaps

- No fixed-seed run; economics not established.
