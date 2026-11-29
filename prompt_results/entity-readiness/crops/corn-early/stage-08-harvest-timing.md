# Stage 8: Harvest timing — right, too early, too late

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_field_status`, harvest work order, drydown forecast. |
| Exported schema | Field id; moisture from inherited corn profile resolution. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `harvest-moisture.ts#estimateFieldHarvestMoisturePct#moistureCoupledHarvestLossPct`; `drying.ts#drydownMoisture#moistureDiscountCents`; `timing-curves.ts#shatterLossFactor`. |
| Engine mutation | Early → high moisture/drying/shrink/immature dock; late → shatter/lodging/ear drop/mycotoxin with reduced (not eliminated) late-frost exposure. |
| Scheduler / Night caller | `runTick` advances drydown. |
| Persisted state / invariants | Lot moisture/grade persist; invariant hub validates. |
| Observation / alert | `get_field_status` publishes moisture and drydown forecast before booking the combine. |
| Ledger / NAV settlement | Effects reach `settledLotPriceCents` at sale. |
| Exact source symbols | `postharvest.ts:167`, `crop-completion.ts:374,425` (grain-handling alias to corn); `harvest-moisture.ts#estimateFieldHarvestMoisturePct`. |

## Stage-specific reality

The Sep 5–Oct 15 window is earlier than full-season corn — the point of the hybrid. With no own grain-handling profile, `corn_early` resolves to `corn`'s 20–28% field / 15–20% market / 13–15% safe moisture, ~22% severe gate, 1.3–1.4¢/bu/pt shrink and 4–8¢/bu/pt drying at the harvest decision; there is no missing-profile default. The shorter season reduces but does not eliminate late-frost exposure.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Grain-handling alias live at harvest | `postharvest.ts:167`; `crop-completion.ts:374,425` | source-verified | full |
| Moisture/drydown/discount live | `harvest-moisture.ts`, `drying.ts#drydownMoisture#moistureDiscountCents` | source-verified | full |
| Shorter season reduces frost exposure | `corn_early.json:45-57`; `frostKillFactor` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Harvest timing is live through the inherited corn grain-handling profile.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.
