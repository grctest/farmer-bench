# Stage 6 — Rate pressure

## Intended behavior

`lat.md/livestock-systems.md#Genetics and breeding` says `replacementRate` sets cull-and-replace pressure and `DEFAULT_MAX_INBREEDING_PCT` bounds inbreeding; `lat.md/nutrient-herd-detail.md#Body condition and hazards` supplies `bodyConditionScore`/`bcsTrend` and feed-reserve coverage as the condition signals that drive a cull. A rate-pressure layer should tell the turnover agent how many head per year it must replace to hold the herd productive, and expose the condition/health trend that makes a cow a candidate.

## What works now

- `replacementRate({cullRate, mortalityRate, growthRate})` (`src/farmbench/engine/livestock-genetics.ts:251-267`) computes retention share from cull, mortality and growth; `DEFAULT_REPLACEMENT_RATES` (`:18-23`) publishes 0.30 for dairy_cow and 0.15 for beef_cow_calf. Both are deterministic pure helpers.
- `projectHerdStructure` (`livestock-genetics.ts:279+`) and `populationProjection` in `livestock-growth.ts:378-402` can project an age-structured herd and replacement counts.
- Condition is live and decays observably: seed-1 bought dairy stock moved from `conditionScore: 5` to 4.42, 3.88, 2.34 and 1.44 over the season; `get_welfare_report` published a `sccScore`, `healthScore` and `issues: ['confined']`.
- `get_herd_status` publishes `feedReserveKg`, `daysOpen`, `rebreedingPressure`, `calvingIntervalDays` and care-ledger ages, which are the raw inputs a replacement decision should consume.

## What is broken / missing now

1. **`replacementRate` has no callers.** A source-wide scan finds only the definition (`livestock-genetics.ts:251`) and a same-named field on `livestock-growth.ts` projection inputs; no tool, observation or Night pass computes or publishes a replacement target. `DEFAULT_REPLACEMENT_RATES` is likewise unreferenced by any handler. The agent is never told "replace ~30% of this herd this year." (DCR-06)
2. **No tool projects stall vacancies from cull + mortality.** Because housing occupancy is unpublished (DCR-05) and `projectHerdStructure` is unwired, the agent cannot compute the replacement ladder — it only learns a cow is gone after head count drops. In the seed-1 fed season, head fell from 10 to 0 by day 60 with no replacement-target alert, so the "keep every stall filled" objective had no decision support. (DCR-06, DCR-02)
3. **Condition/SCC do not feed cull value.** `defaultCullPriceCentsPerHead` discounts only condition (factor 0.6–1.0), not SCC or mastitis, and `cull_livestock` ignores `cullClass`/`monthsLate` (DCR-08). The economic pressure to cull a low-value cow is weaker than the published signal set implies.
4. **Dry-off arrives too late in the planning window.** With the live 305-day threshold (DCR-07), the cull-or-replace decision for a dairy cow is signalled at day 305 of lactation, leaving under 60 days in a 365-day run to source, rear and settle a replacement.

## Exact fixes

- Wire `replacementRate` and `DEFAULT_REPLACEMENT_RATES` into `getGeneticsStatus`/`get_herd_status` and `buildObservation`: publish `replacementTargetHead = ceil(head * DEFAULT_REPLACEMENT_RATES[speciesId])`, `projectedCulls` and `projectedMortality` using the live mortality and cull signals. Add a `replacement_due` alert when `head` falls below target.
- Use `projectHerdStructure` to project stall vacancies over the next 30/60/90 days and expose it through a read tool so the buy/rear ladder can be planned before a stall sits empty.
- Include SCC/mastitis and `cullClass`/`monthsLate` in `defaultCullPriceCentsPerHead` and in `cull_livestock`, so the published condition signal changes the realizable cull value.
- Move live dry-off to the calibrated 245-day threshold so replacement planning starts with a positive horizon.

## Findings

DCR-06, DCR-07, DCR-08.
