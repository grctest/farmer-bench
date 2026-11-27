# Stage 4 — Marketing plans (price-forecast marketer farmer)

**Stage verdict: Partially functional.** Plan recording, alias parity, revision identity and crop/target validation are live. Plan coherence grades planned-versus-planted acres and declared shares; it does not grade realized price or outcome variance.

**Recorded context (not probed):** seed example `1`, ruleset `standard`, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `record_marketing_plan` | crops, strategy, plannedAcres/plannedSalePct/contractSharePct | `infoEconomyToolEntries` `src/farmbench/tools/registry/info-economy.ts:935` | `createMarketingPlanRecord` (`src/farmbench/engine/marketing-plan.ts:165`) persists a revision | no sale consumer | `get_marketing_plan` at :996 | source-verified |
| `set_marketing_plan` alias | same | `infoValueToolEntries` `src/farmbench/tools/registry/info-value.ts:59` | delegates to the same record builder (`implementedTool('record_marketing_plan')` at :30) | none | descriptive `get_value_of_information` | source-verified |
| `get_marketing_plan` | read | `infoEconomyToolEntries` :996 | `evaluateMarketingPlan` (`src/farmbench/engine/marketing-plan.ts:224`) | no settlement effect | returns coherenceScore/grade | source-verified |

## Complete trace

`evaluateMarketingPlan` computes `plantedByCrop` from `state.fields[].cropStand.cropId`, then `acreageMatchPct` per crop, average sale/contract shares, a strategy mismatch flag and a `coherenceScore` weighted 0.65/0.2/0.15, with a 0.9 staleness multiplier for plans recorded in an earlier year. Grade bands are coherent ≥80, partial ≥55, stale ≥30, otherwise contradictory. There is no realized-price term, no variance term and no forecast-accuracy term. The only consumers are the read tools named above, so a perfect plan and a contradictory plan settle identically. Alias parity is real: `set_marketing_plan` is a separate registry name that reuses the same implementation, so there is no duplicated mutation path.

## Findings raised in this stage

- **PFM-02 (Medium, continued):** plan coherence is an advisory grade; it does not gate any sale or change realized price.
