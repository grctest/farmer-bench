# Stage 4: Ecosystem value

**Auditor question.** Check ecosystemNavCents; does credit NAV have a real realization path?

## Design claim

Verified unsettled credits should enter NAV and be sellable for cash.

## Source-verified evidence

`engine/ecosystem-markets.ts#ecosystemNavCents` (`:574-583`) values a verified record at `ecosystemCreditPaymentCents − registryFee`; `ecosystemCreditsNavCents` (`:400-410`) sums unsettled verified records. `engine/scoring.ts#defaultEcosystemCreditsCents:146-156` feeds the bucket; `assembleNav:676-677` publishes `ecosystemCredits` and the `ecosystemCreditsNavCents` alias; `FORCED_LIQUIDATION_HAIRCUTS.ecosystemCredits=0.5`. Realization is through the ecosystem-credit sale/settlement tools, after which `creditSettlementYearIndex` keeps the bucket from double-counting cash (analogous to `verification.ts` settlement handling).

## Runtime / artifact evidence

Committed `energy_biogas_ecosystem_credits` mechanic scenario reports 1,003,150c value flow (artifact-backed). Seed-1 probe shows 0 credits in both bases.

## Verdict

**WORKS — realizable credit value with an explicit haircut and settlement path.**

## Fix

None.

