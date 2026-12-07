# Stage 3 — Accrual

Do credits accrue and pay from real acres? `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystemCreditUnits`, `ecosystemCreditPaymentCents`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | NAV/payment readouts |
| Reachable | Yes | called at enrollment and verification |
| Executed | Yes | units from acres × years × rate |
| Effective | Yes | uncertainty reduces units |
| Observable | Yes | `creditsIssued`, `settlementQuoteCents` |
| Settled | Yes | `ecosystemCreditPaymentCents` |
| Repeatable | Yes | deterministic rounding to 0.001 |

## Trace

- Rates: `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` carbon 0.35, water_quality 12, biodiversity 1, nitrogen 8 (`src/farmbench/engine/ecosystem-markets.ts:40`).
- `ecosystemCreditUnits` = `acres × years × rate × (1 - uncertainty/100)`, rounded (`:129`).
- `ecosystemCreditPaymentCents` = `credits × program.credit_price_cents` (`:761`).
- Source symbols: `src/farmbench/engine/ecosystem-markets.ts:40`, `:129`, `:761`.
- Evidence class: source-verified.

## Notes

Accrual is real arithmetic over enrolled acres; it is not minted from a caller label. It is charged once per year at verification (`verifyEcosystemCreditsForYear`, stage 4).
