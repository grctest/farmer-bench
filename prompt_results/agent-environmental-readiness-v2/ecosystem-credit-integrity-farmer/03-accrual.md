# 3. Accrual

## Question

`ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystemCreditUnits`,
`ecosystemCreditPaymentCents`; do credits accrue and pay from real acres?

## What the design says

`lat.md/marketing-channels.md#Ecosystem markets`: rates are 0.35 carbon, 12
water-quality, 1 biodiversity and 8 nitrogen credits per acre-year, reduced by
measurement uncertainty; `ecosystemCreditPaymentCents` settles at the programme
`credit_price_cents`.

## Verified maths (source + engine probe)

`ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`
(`src/farmbench/engine/ecosystem-markets.ts`) is:

| Kind | Rate / acre-year | Catalog price (c) | Revenue / acre-year |
|---|---|---|---|
| carbon | 0.35 | 1,800 | $6.30 |
| water_quality | 12 | 900 | $108.00 |
| biodiversity | 1 | 2,200 | $22.00 |
| nitrogen | 8 | — (no program) | dead entry (F9) |

`ecosystemCreditUnits(program, acres, years, uncertaintyPct)` computes
`round(acres × years × rate × (1 − uncertainty/100), 3)`; the runtime check is
14 credits for 40 carbon acres × 1 year at 0 % uncertainty.
`ecosystemCreditPaymentCents(program, credits)` = `round(credits × price)`.
The probe confirms: `creditsIssued = 14`, `settlementQuoteCents = 25200` for the
40-acre carbon season record (`probes/probe-ecosystem-loop.seed1.out` →
`downstreamWithAcceptedEvidence.verify`).

## Are credits tied to real acres?

- Yes, bounded by the field: `ecosystemFieldPracticeEligible` reports
  `acres_exceed_field` when `acres > field.acres`, and
  `ecosystemEvidenceValid` re-checks `record.acres > field.acres` against the
  live field at verification.
- No free credit accrual: a record is created `enrolled` with no
  `creditsIssued`; credits exist only after `verifyEcosystemCredits` /
  `verifyEcosystemCreditsForYear` succeed, and the one-season path issues exactly
  one year of credits per crop year (`verifyEcosystemCreditsForYear` pins
  `years = 1`, and the once-per-year guard refuses a second pass).
- Measurement uncertainty is caller-controllable only within `[0,100]`
  (`ecosystemEnrollmentRecord` and `ecosystemCreditUnits` throw otherwise); the
  remote-sensing missing-imagery penalty is an engine floor of 5 % applied in
  `verifyEcosystemCreditsForYear`.

## What is broken or missing

- **The acre tie is only enforced on the season path (Medium, F7).**
  `enroll_ecosystem_market` (catalog term) does not block `acres_exceed_field`
  at enrollment; it books `record.acres` and charges the fee, then verification
  rejects with `invalid_evidence`. An agent can over-declare and pay for a
  record that can never verify.
- **`ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR.nitrogen` is dead config (Low, F9)**:
  no shipped programme has `kind: "nitrogen"`, so the rate never reaches a
  record. Either add a nitrogen program or drop the row.
- **No accrual occurs automatically without a verified practice.** That is
  correct by design, but combined with F1 it means the public surface accrues
  *nothing* from real work.

## Evaluation

The arithmetic and the acre/evidence coupling are sound; the failure is
upstream at the evidence seam (stage 4). With accepted evidence the engine pays
exactly `acres × rate × price`, rounded to cents, from catalog prices.

## Evidence

- `probes/probe-ecosystem-loop.seed1.out` →
  `downstreamWithAcceptedEvidence.enrollment`, `.verify`,
  `.nav`, `.settle`.
- Static: `src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`,
  `#ecosystemCreditUnits`, `#ecosystemCreditPaymentCents`,
  `#ecosystemRegistryFeeCents`.

## Fix directions

1. Validate acreage at enrollment on the catalog-term tool (reuse the season
   tool's eligibility gate).
2. Remove or wire `nitrogen` (add a catalog programme, or delete the unused row
   so the type and the catalog agree).
