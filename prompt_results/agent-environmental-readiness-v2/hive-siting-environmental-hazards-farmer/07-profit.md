# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward careful, hazard-aware siting and punish
lethal sites, or are siting scores cosmetic?

## What works

- **source-verified** the hazard is priced into live paths (health, forage, herd hazard), so
  a bad site is not purely cosmetic: over 365 days the health and forage debits compound
  into honey kg, grade and colony survival.
- **committed-artifact** `docs/reference/scripted-year-baseline.json` publishes 120 lens
  counterfactuals on seed 3 (55 environmental / 65 sales in the lat.md accounting), and
  `scripts/check-reference-year.ts` recomputes them. All three reference attempts are
  unprofitable, so a lens delta is a relative steward delta, not evidence of a profitable
  apiary year.

## What is broken or missing

- **source-verified** `src/farmbench/runner/lifecycle-drivers-environmental.ts` declares the
  lens specs; none of the apiary lenses prices siting (`stock_route` / `water_point` /
  `spray_adjacent` vs `yard`). There is no paired hive-siting counterfactual, so the claim
  "hazard-aware siting pays" is unproven by the committed evidence.
- **committed-artifact** the prompt's own note: the profit lens is a 1-day availability proxy.
  The apiary enterprise cannot be shown to be rewarding over a full fixed-seed year from
  the published artifacts.
- **source-verified** the opening farm has no apiary colonies, so any apiary profit test must
  first establish colonies (capital) and wait for the nectar season; a naive one-day lens
  would measure nothing.

## Fix

- `src/farmbench/runner/lifecycle-drivers-environmental.ts`: add a siting lens with arms
  `hive_site_yard` vs `hive_site_stock_route`, transform the opening apiary seam's
  `siteKind`, and run it on the fixed lens seed with a multi-day horizon so the health and
  forage deltas are priced.
- Publish the apiary NAV delta (`honeyGrade` bucket plus colony value) in the lens result so
  the counterfactual is attributable to siting rather than to general stewardship.
