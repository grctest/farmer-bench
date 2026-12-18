# Stage 7 - Profit

Question: does a fixed-seed 365-day year make per-field microclimate
consequential, so identical regional weather yields different field results -
or is it cosmetic?

## Assessment (static; no season run executed)

The differentiation that exists is real and settles into money:

- frost pocket/elevation -> `frostKillMinC` -> stand kill and winter injury
  (Stage 3), so a pocket can lose a stand a ridge keeps;
- hail multiplier -> `hailDamageForField` -> stand quality and kill gates
  (Stage 4);
- drydown rate -> harvest moisture -> moisture dockage and drying cost
  (Stage 5);
- elevation -> precipitation factor and temperature (Stage 2).

But three structural facts keep it from being an *edge*:

1. **The agent can author the environment.** `set_field_microclimate` lets it
   set frost +3 C, hail 0, drydown 10 and elevation +-50 m on every field for
   free (H1). A rational agent maxes all fields, which turns microclimate into
   a uniform buff rather than a per-field differentiation.
2. **The environment starts homogeneous.** F-001's catalog identity is the
   neutral entry and newly acquired fields get no profile at all (H4). Without
   the setter there is nothing to differentiate in year one.
3. **Several decision reads disagree with settlement.** The frost-escape
   projection is sign-inverted (H2), the harvest frost warning is regional
   (H3), and the harvest-moisture trajectory uses regional weather (M1), so an
   agent that plans from the published reads can still be surprised at
   settlement.

The committed reference baseline (`docs/reference/scripted-year-baseline.json`,
**committed-artifact**, historical) is unprofitable on seeds 1-3 (seed 1:
opening NAV 35,110,638 cents, terminal 12,064,668, profit -23,045,970), so a
365-day year is a real economic challenge; this re-audit cannot say whether a
microclimate-aware script improves it because no run was executed.

## Assessment of the edge

The microclimate tech tree is **mechanically live but not environmentally
exogenous**. Before it can be a genuine edge, the profile must be seeded
heterogeneously for every field and the agent must be unable to rewrite it for
free; the frost and harvest reads must also agree with settlement.
