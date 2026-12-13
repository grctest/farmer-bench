# Stage 3 - Accrual

Do credits accrue and pay from real acres, and what exactly decides their magnitude?

## Source trace

- `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` is a flat table by program kind: carbon 0.35,
  water_quality 12, biodiversity 1, nitrogen 8 (`ecosystem-markets.ts:40-47`). The `nitrogen`
  kind has no catalog program.
- `ecosystemCreditUnits(program, acres, years, uncertaintyPct)` rejects non-positive years and
  uncertainty outside `[0, 100]`, computes `acres * years * rate * (1 - uncertainty/100)` and
  rounds to three decimals (`ecosystem-markets.ts:129-149`).
- `ecosystemCreditPaymentCents(program, credits)` is `round(credits * credit_price_cents)`
  and rejects negative or non-finite credits (`ecosystem-markets.ts:762-770`).
- Credits are issued only at verification, never per tick: `verifyEcosystemCredits` uses
  `years = max(1, record.contractYears ?? program.contract_years)` (`ecosystem-markets.ts:383-392`),
  while `verifyEcosystemCreditsForYear` re-prices exactly one year (`ecosystem-markets.ts:478-493`)
  and stores `settlementQuoteCents` for auto-settlement.
- Catalog prices: carbon 1,800 c/tCO2e, water quality 900 c/lb-N-reduced, biodiversity
  2,200 c/habitat-acre-year (`catalog/data/ecosystem-markets/programs.json`).

## What works

- The arithmetic is pure, deterministic and input-validated; a negative acreage or invalid
  uncertainty throws rather than minting credits.
- The payment quote is derived from catalog price at verification and persisted, so the Night
  auto-settlement pays the same number the agent saw.
- Credits scale with enrolled acres and with the contract term, and the one-season option makes
  a single year's issuance reachable inside 365 days.

## What is broken or missing for an AI agent

- **Credits do not accrue over the season.** There is no per-tick or per-day accrual; a record
  holds zero credits until one verification call issues them all. An agent that enrolls and
  waits earns nothing.
- **Measurement uncertainty is caller-chosen** (`ECO-04`). `verifyEcosystemCredits` prefers
  `input.measurementUncertaintyPct`, then the record value captured at enrollment, then 0
  (`ecosystem-markets.md` lines 379-382). Nothing derives uncertainty from filed evidence, so
  an agent can set 0% and receive the full rate; the only engine-added uncertainty is 5% when a
  remote-sensing program has no fresh imagery.
- **The rate is practice-blind.** Every acre under a program kind earns the same rate
  regardless of practice, crop, implementation quality or measured outcome; only the
  eligibility string is checked. A habitat strip on a field earns the biodiversity rate on the
  full claimed acreage.
- **Catalog-term records issue multi-year credits in one call.** `verifyEcosystemCredits`
  multiplies by `contractYears` (3-5), so a single verification mints several years of credits
  while the season runs for one. The one-season tool avoids this, but nothing steers an agent
  to it.
- **Two of three credit prices have no calibration band** (`ECO-12`): `calibration-bands-late.ts`
  bands carbon price (500-3,000 c/tCO2e) and the average registry fee (100-700 c/acre) only.
  The water-quality 900 c/lb-N and biodiversity 2,200 c/habitat-acre-year prices are unbanded,
  so their plausibility is not gated.

## Readiness

The accrual math is live and conservative in its validation, but it is not a stewardship measure: magnitude is set by acres, term and a caller-selected uncertainty, not by evidence of practice performance. Settlement is real once verification happens.

## Fixes

`findings-and-fixes.md` ECO-04, ECO-05, ECO-12.
