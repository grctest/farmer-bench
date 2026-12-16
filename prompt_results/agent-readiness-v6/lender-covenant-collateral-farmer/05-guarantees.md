# Stage 5 - Guarantees

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `request_credit product=government_guaranteed`; `get_lender_status whatIf guaranteePct` |
| Reachable | Pass - M/A/E, eligibility |
| Executed | Pass (source) - underwriting decision and scheduled disbursement |
| Effective | Pass (source) - fee posts at the published bps |
| Observable/recoverable | Pass - preview vs posted |
| Settled/durable | Pass (source) - once per disbursement |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Guarantee fee is 150 bps | `src/farmbench/engine/lender.ts#GUARANTEE_FEE_BPS` | SV |
| Fee is computed and posted in underwriting | `lender.ts:1300` (`feeCents = round(guaranteedCents * GUARANTEE_FEE_BPS / 10000)`) | SV |
| Quote helper is shared by the what-if and the tool | `#guaranteePricingCents`; `finance-credit.ts:423`; `lender.ts:1384` | SV |
| Credit decision is state-derived | `src/farmbench/engine/credit.ts#creditDecision` | SV |
| Rate derives from prime + spread | `#creditRateBps`, `#DEFAULT_PRIME_PCT` | SV |
| Calibrated lender table exists | `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS` | SV |

## Trace

- Tools: request credit; status what-if.
- Availability: product eligibility, documents.
- Handler mutation: application, scheduled disbursement, fee.
- Night: disbursement settlement.
- Persisted state: applications, term loans.
- Observation: what-if quote.
- Ledger/NAV: fee and cash/debt.
- Rejection/recovery: denial reason and FSA fallback.

## Notes

The what-if guarantee calculator and the live posting share `guaranteePricingCents`/`GUARANTEE_FEE_BPS`, so preview and charge agree. `M-43-3` is fixed.

## Assessment

The guarantee path is live, not quote-only.
