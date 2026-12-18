# Stage 7 - Profit

## Assessment

- The weather gate is economically real in the colony tick: `forageIndex`
  multiplies nectar flow, and rain above 5 mm, frost, wind, smoke and drought
  each cut it. Siting, feeding, water, treatment, harvest and sale are all
  priced actions (stages 2-6, source-verified).
- The agent's edge is to place hives on a bloom field, keep colonies fed and
  watered, time harvest against winter stores, and price the honey through the
  buyer band. The mechanics support all of those, with the defects listed
  below.
- **No fixed-seed 365-day run was executed.** The prompt's post-remediation
  note says a foraging counterfactual is present; it exists in the lens set,
  but it is a synthetic honey-lot value patch rather than a weather-driven run
  (**committed-artifact**, BEE-21). The committed reference (`docs/reference/
  scripted-year-baseline.json`) records all three reference attempts as
  unprofitable (**committed-artifact**, per `lat.md/scoring.md`).
- The apiary's calibrated surplus band (55-75 lb/hive/year) is close to the
  gross season production implied by the catalog flow (`daily_nectar_flow_kg`
  0.08 x ~181 days x starting population/health), not clearly a surplus after
  the 60 lb/hive winter reserve; the winter reserve must be fed or retained,
  which changes the cash picture. This is a calibration-label question, not a
  proven loss.

## Assessment of the edge

**Partially ready.** The gate is live and consequential, but (1) the published
forage readouts disagree with settlement and with each other (BEE-01), (2)
honey and pollination use different weather curves (BEE-03) and the harvest and
flowering gates use different weather (BEE-04), (3) grade never sees foraging
weather (BEE-05), and (4) siting hazard and bloom are double-applied to honey
gain (BEE-06). Two weather-modelled counterfactuals would be needed before the
season's honey outcome can be attributed to flyable days.
