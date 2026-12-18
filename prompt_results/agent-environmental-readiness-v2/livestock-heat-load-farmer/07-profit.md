# Stage 7 - Profit

## Assessment

- Heat load has real economics through settled channels (**source-verified**
  in stages 2-6): intake/yield cuts reduce egg and milk output and gain
  (`livestock-tick.ts:911-945`, `1589-1612`), warm bulk tanks force graded
  milk dumps (`dairy-operations.ts:195-295`), fertility losses delay calving
  and reduce weaned output, mortality removes book value, and welfare bands
  move premiums.
- Mitigation has real costs: shelter 8,000/22,000/60,000 cents
  (`registry-livestock-followups.ts:1021-1027`), airflow 4,000 cents
  (`registry-livestock-husbandry.ts:1240-1245`), cooler service and emergency
  tank cooling (`animal-care.ts:2010-2088`), sync protocols 26,000-38,000
  cents and embryo transfer 250,000 cents
  (`advanced-reproduction.ts:77-80`).
- The agent's edge - allocate shelter/cooling where heat load is highest and
  protect conception in hot spells - is supported by the mechanics, but the
  marginal-benefit calculation is distorted by the double layer charge (H2),
  the missing heat-dome uplift (H1) and the missing applied heat readout (M6).
- No fixed-seed 365-day run was executed for this audit (operator compute
  limit), so profitability of the heat strategy is **unproven here**. For
  context only, the committed scripted-year baseline
  (`docs/reference/scripted-year-baseline.json`, **committed-artifact**) shows
  all three reference seeds unprofitable for a scripted year; it is not an
  agent heat-mitigation strategy and does not settle this question.

## Assessment of the edge

Heat mitigation is live and consequential, but not yet auditable: the two High
findings (heat-dome gap, double layer charge) and the observation gap change
what the agent should be willing to pay for shade and cooling. Fixing those
before any season scoring is the priority.
