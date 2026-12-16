# Stage 7 - Profit

## Assessment

- Thermal time is the scheduler of the season: it decides when a crop flowers,
  fills, matures and can be harvested, and therefore when frost/heat/pest hazards
  hit and when cash arrives. That is economically load-bearing
  (source-verified stages 3 and 6).
- The light-specific edge (photoperiod, vernalization) is confined to the one
  long-day crop, which cannot mature in-year on the default seed - so for
  profit purposes day length is currently cosmetic on the scored horizon, which
  is exactly the prompt's Critical caveat.
- No light-driven counterfactual lens exists: `COUNTERFACTUAL_LENSES` prices soil,
  structure, herd, grade and power seams, not day length or photoperiod
  (committed-artifact, `lat.md/validity-evidence.md#Counterfactual lens harness`).
- No fixed-seed 365-day run was executed. The reference year is unprofitable on
  all seeds (`docs/reference/scripted-year-baseline.json`).

## Assessment of the edge

GDD is consequential; light is not yet. The highest-value change is to make a
light-sensitive crop viable in-year and add a photoperiod lens, so the agent can
be rewarded for placing sensitive stages in favourable light rather than only
for thermal timing.
