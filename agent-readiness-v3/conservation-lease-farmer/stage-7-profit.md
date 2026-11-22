# Stage 7 - Profit

**Question:** does a fixed-seed 365-day year reward well-chosen enrollments and punish broken obligations through clawbacks, or are enterprises cosmetic?

**Intent:** `lat.md/scoring.md#NAV and outcomes` defines `scoreFarmRun`, dual bases, and forced-liquidation haircuts; `lat.md/land-water.md#Reconsidered land enterprises` frames easements and leases as annual land-income choices; `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` records that profitability floors and fixed-cost/yield calibration remain open requiring external data or a product decision.

## What works now

- Enrollment and early termination produce real, balanced ledger postings and cash movement (stages 2 and 5), so an enterprise is not a no-op: it changes `finance.cashCents` and the ledger, which are scoring inputs.
- Full-year seed-1 probe (`createRun` seed 1, 365 `advance_one_day` calls, `scoreFarmRun(opening, terminal)`):
  - No-op baseline: opening NAV 26,586,000c, terminal NAV 21,178,013c, profit **-5,407,987c** (-$54,079.87).
  - Easement on 40 acres from day 1: opening NAV 26,586,000c, terminal NAV 21,438,013c, profit **-5,147,987c** (-$51,479.87).
  - The delta is exactly +260,000c (+$2,600), the one-time enrollment payment. The strategy is therefore *economically real but small*: it improves NAV precisely by the published band and nothing else.
- The clawback is equally real: early termination returned -52,000c (-$520), a 20% reversal of the payment, verified in stage 5.

## What is broken or missing now

- **CL-06 (MEDIUM, still-open cross-persona): enterprises are effectively cosmetic to profitability.** Seed 1 still loses ~$51.5k with or without the best available enrollment. `scoreFarmRun`/`navCore` have no land-enterprise asset or obligation bucket (`src/farmbench/engine/scoring.ts:419,465`); `landMarketValueCents` only counts owned parcels (`:567`), and `FORCED_LIQUIDATION_HAIRCUTS` (`:325`) has no land-enterprise/receivable key. The only score effect is the one-time cash credit. This matches the documented open item: fixed-cost/yield calibration and the missing profitability floor (`lat.md/agent-readiness.md#Final remediation pass (current implemented state)`, `lat.md/validity-evidence.md#Baselines`).
- **CL-03 (HIGH): broken obligations are not punished.** There is no breach detection (stage 4), so "punish broken obligations through clawbacks" cannot happen. The only clawback is a voluntary early exit, which the agent chooses; nothing in the year's simulation forces it.
- **CL-05 (MEDIUM): no recurring annual payment.** The enrollment books once and the term over-extends into year 1 without auto-renewal or auto-sweep. Over a multi-year horizon the landlord gets one payment for two years of restriction, which inverts the intended annual-income economics.
- **CL-01/CL-02 (HIGH): decision inputs are hidden and the restriction is not action-enforced.** The agent cannot see the band through tools and can plant the enrolled field into a frozen stand, so even a correct strategy choice is neither informed nor protected.
- **CL-07 (LOW):** with one field in the standard opening, the maximum annual land-enterprise income in this scenario is $2,600 (easement) or $1,000 (hunting lease). Even a perfectly managed landlord cannot close a ~$54k fixed-cost gap without land acquisition, which is out of scope.

## Exact fixes

- This cannot be closed with an arbitrary constant. Per `lat.md/agent-readiness.md`, resolving the ~$50k deficit requires external economic data or a product decision on fixed household/rent costs and yield calibration; do not invent a profitability floor in `scoreFarmRun`.
- Still locally implementable: (1) add a `landEnterprise`/annual-lease-receivable NAV bucket with a `FORCED_LIQUIDATION_HAIRCUTS` key and a line in `navAssetTotalCents` plus `NavBreakdownSchema` reconciliation, so the income stream and its obligation are valued rather than disappearing into cash; (2) wire the night-sweep and breach-clawback paths from stages 3-5; (3) publish the bands from stage 1 so an agent can actually select the better enterprise.
- Add a regression driver/probe asserting that a land-enterprise-only seed-1 year improves NAV by exactly the published band and that an early exit reverses the published clawback share - this pins the mechanics even while the absolute profitability floor remains an open economic-data decision.
