# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward high-radiation years and punish low ones, or is solar revenue cosmetic?

## What works

- **source-verified** revenue is not cosmetic: `settleEnergyContracts` prices the season's summed
  `solarMj` (regime-adjusted), and a cloudy/wet year produces proportionally fewer kWh and less
  contracted revenue above the floor (`diversified-enterprises.ts:944-985`).
- **source-verified** the regime solar multipliers are real on the settlement path (wet ×0.7, drought
  ×1.15, `weather.ts:2170-2182`), so the same site and seed earn different revenue in different years.
- **committed-artifact** the reference year publishes 120 lens counterfactuals on seed 3, including
  `solar-radiation-generation-farmer` (delta 1,320,000c, pass), and all three reference attempts are
  unprofitable (`docs/reference/scripted-year-baseline.json:14-44,736-744`).

## Gaps

- **The solar lens is a proxy** (F3): `powerLens` patches `power.availabilityFactor` (1 vs 0.5) and a
  synthetic electricity lot; its careful-arm hash is identical to the other power lenses. No lens
  varies solar radiation or settles an energy site.
- **The floor caps the downside** (F4): a bad year still pays 20% of the annual contract, and a
  zero-output site collects it every year, compressing the radiation signal.
- **The enterprise cannot profit in one season** (N1): the 60% structure basis, 10% decommission
  payable and 7.5-year payback dominate one year of revenue, so conversion is NAV-negative even in a
  perfect year. The reference artifact's unprofitability is consistent with that.
- **No attributable evidence** (N6): the settlement result aggregates sites, so a profit delta cannot
  be traced to radiation vs. condition vs. floor.
- The profit lens is a **1-day availability proxy**, exactly as the prompt caveat says; there is no
  paired high/low-radiation counterfactual in `PAIRED_ENVIRONMENTAL_LENSES`.

## Fix

- Add a paired `solar_high`/`solar_low` lens: convert a field to solar in both arms, transform the
  opening climate/weather seam (or the site's `lastSettledSolarMjTotal`), settle on a multi-day horizon
  and require a positive NAV delta for the high-radiation arm; publish per-site `kwhGenerated` and
  `revenueCents` in the evidence so the delta is attributable to radiation.
- Recalibrate or re-basis the energy asset so a single season is not dominated by the resale haircut
  (N1), and scale the floor by minimum availability (F4).
