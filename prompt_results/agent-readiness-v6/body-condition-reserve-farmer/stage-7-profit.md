# Stage 7 — Profit

## Stage verdict: Not verifiable

Survival and production are live, but cull/auction value ignores body condition and no watched-vs-neglected counterfactual exists; a source-only audit cannot claim the vigilance strategy pays.

## Scope

Compare watched, neglected, frozen and under-fed herds through survival, production, cull/sale condition, inventory, cash and NAV.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | sale/cull tools, `manage_livestock`, `get_welfare_report` | source-verified |
| Provider schema/fallback/aliases | product/head aliases normalized | source-verified |
| Dispatcher validation | sale gates and result codes | source-verified |
| Handler | `auctionBookValueCentsPerHead` (registry-livestock-depth.ts:107-144) prices cull value from catalog meat price × weight × 0.74 plus genetics adjustment; no BCS factor | source-verified |
| Engine mutation | condition reaches herd NAV through `livestockNavValueCents`; mortality removes head/value | source-verified |
| Night caller | Night herd tick updates condition, production and mortality | source-verified |
| Persisted state/invariants | cash/ledger agreement, head/value invariants | source-verified |
| Observation | condition trend, reserve cover, welfare report | source-verified |
| Ledger/NAV/scoring | `livestockNavValueCents`, `welfarePremiumMultiplier`; committed reference seeds 1/2/3 = −2,095,172 / −3,531,137 / +1,315,119¢ | committed-artifact |

## Positive path

A watched herd keeps condition, survives, produces and sells at genetics-adjusted cull value with a welfare premium where eligible.

## Negative/guard path

A neglected herd loses condition/head and NAV; no source evidence shows the condition score itself changing sale price.

## Findings

- **BC-03 (Medium):** `src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead` ignores BCS/condition; fix by multiplying the settled cull value by a bounded condition factor derived from `conditionScoreFromHealth`/`bodyConditionScore` and feeding the same factor into `livestockSaleGate`/welfare premium.
- **BC-04 (Low):** no condition/reserve counterfactual or profitability floor; fix via a paired watched-vs-neglected lens in `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` and a reviewed floor.

Source label: source-verified for mechanics; committed-artifact for baseline. No runtime probe was run.
