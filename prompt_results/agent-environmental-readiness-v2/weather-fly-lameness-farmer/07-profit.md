# Stage 7 - Profit

Static re-audit; no 365-day run was executed (compute limit), so this is an
assessment from published prices and code paths, not a measured season.

## Assessment (source-verified prices)

- Shearing is strongly cash-positive: `WOOL_LB_PER_SHEEP_SHEARING` = 8 lb and
  `WOOL_CENTS_PER_LB` = 113 (before the grade multiplier), i.e. ~904
  cents/ewe of wool against a 2,000-cent shear task plus crew hours
  (`animal-enterprises.ts`, lines 268-297;
  `livestock-husbandry.ts#shearingYield`, lines 1774-1826).
- Fly control is cheap relative to the hazard it prevents: `max(500, head*50)`
  cents once per summer vs sheep fly pressure of `0.4` health/day plus
  mortality for the whole season (`registry-livestock-parasites.ts`, lines
  251-311; `livestock-husbandry.ts`, lines 873-892).
- A footbath is 1,000 cents and resets a 21-day stamp; hygiene is 1,200 cents.
- Husbandry losses settle into health, mortality, condition and therefore
  value, welfare premium and sale gates (`livestock-tick.ts`, lines 942-984;
  `livestock-welfare.ts#welfarePremiumMultiplier`).
- The lens counterfactual exists in the committed baseline:
  `weather-fly-lameness-farmer`, seed 3, NAV delta 418,333 cents, pass true
  (`docs/reference/scripted-year-baseline.json`; committed-artifact).

## Where the economics invert

- **Paying once can switch off the penalty.** A footbath-only (1,000 cents) or
  free housing-check record suppresses fly-strike, no-FEC and lameness legs
  for the year (H1). The cheapest action dominates real husbandry.
- **Free healing.** Repeated `housing_check` calls raise health by 0.5 each at
  zero cost (H2), which also raises welfare and sale readiness.
- **Hygiene's fly benefit is unprovable.** Its value reaches mastitis,
  ammonia and disease introduction, not flies or lameness (stage 5).
- **The counterfactual is generic.** The `weather-fly-lameness-farmer` spec
  patches only `healthPct`, `valueCents` and `feedReserveValueCents`
  (`lifecycle-drivers-environmental.ts`, lines 762-771 and 925-931), the same
  patch used by the cold-wet and heat-load lenses; it does not set a parasite
  programme or footbath stamp, so the 418,333-cent delta does not evidence the
  fly/lameness mechanics (Low; L8).

## Verdict

The loop is live but gameable. A careful agent is rewarded for shearing, fly
control and hygiene (through disease), but a lazy agent is rewarded even more
for creating a parasite-programme record and calling a free housing check.
Fixing H1/H2 is worth more than any other change in this lens.
