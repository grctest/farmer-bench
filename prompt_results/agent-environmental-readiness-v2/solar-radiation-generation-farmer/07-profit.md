# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward high-radiation years and punish low ones, or
is solar revenue cosmetic?

## What works

- **source-verified** revenue is not cosmetic: `settleEnergyContracts` prices the season's
  summed `solarMj`, and a cloudy year (lower cloudFactor) produces proportionally fewer kWh
  and less contracted revenue above the floor.
- **committed-artifact** the reference year publishes 120 lens counterfactuals on seed 3;
  the solar/energy seam is represented only through availability-style proxies, and all
  three reference attempts are unprofitable.

## Gaps

- **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` varies solar
  radiation for an energy site; there is no paired high- vs. low-radiation counterfactual.
- **committed-artifact** the prompt's note: the profit lens is a 1-day availability proxy and
  payback ignores metered output.
- The floor at 40% of contract revenue caps downside, so a bad solar year cannot be fully
  punished in one season; the agent's siting/technology choice is also per-acre flat.

## Fix

- Add a `solar_irradiance` lens: convert a field to solar in both arms, transform the
  opening `climate`/weather seam (or the site's `lastSettledSolarMjTotal`), settle, and
  require a positive NAV delta for the high-radiation arm over a multi-day horizon.
- Publish the per-site `kwhGenerated` and revenue in the lens evidence so the delta is
  attributable to radiation rather than to general stewardship.
