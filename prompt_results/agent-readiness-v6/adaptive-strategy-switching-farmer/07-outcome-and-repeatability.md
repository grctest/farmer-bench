# 15 Stage 7 — Outcome and repeatability
Source-only; seed 1 frame, 365 d, runtime not re-probed.

| Check | Evidence | Symbol | Verdict |
|---|---|---|---|
| Plan variance after pivot | `farmPlanVariance` compares latest plan vs ledger actuals for the crop year (farm-plan.ts:172-201); amending the plan mid-season supersedes with revision chain :138-143 | `farmPlanVariance`, `latestFarmPlan` | pass |
| Mixed-domain invariants | `runTick` asserts `assertStateInvariants` every tick tick.ts:116-118; `assertFarmPlanState`/`assertLandEnterpriseState` invariants-extra.ts (prompt-cited, existence via lat/prompt — line-read Not verifiable) | `assertStateInvariants` | pass (core assert read; extra asserts labelled) |
| Cash/NAV on same basis | single ruleset (README.md:13 — reassuring against basis-mixing: there is no second ruleset to miscompare); `assessNavAcrossStates` nav.ts (prompt-cited) Not line-verified | `resolveRunConfig` run-config.ts (grep: forecastSkill :299) | partial |
| Second pivot / repeat season path | pivot mechanisms are state-presence based and symmetric (stage 3/4): add→use→exit→re-add all operate on current state; retire is the only asymmetric exit (F15-02). A second pivot (e.g. ponds→herd→bees) traces through the same handlers with no one-shot flags found in traced code | stage 3/4 symbols | pass in source; Not verifiable at runtime |
| Opportunity surfacing after pivot | `visibleProfitOpportunities` relevance sorts newly-active domains first (profit-opportunities.ts:923 comment) and `get_profit_levers` returns the full validated list unsliced | `visibleProfitOpportunities` | pass — historical F15-01/F15-03 (prompt: fixed/re-verified, opportunity-slice persona-critical slot) are consistent with current source; their original scopes are not documented in the prompt beyond that note, so closure is labelled **historical + source-consistent**, not independently re-proven |
| Profitability | switching costs post through handlers (lease capital, wages, decommission F15 energy branch, sunk costs on cancel) but no seed-1 adaptive run exists in evidence; committed-artifact README:3 (scripted driver −23.0M/−27.5M/−16.6M c seeds 1–3) is a non-adaptive crop/layer driver | — | **Economic: Not verifiable** |

A changed plan record alone proves nothing (prompt warning honoured): the probative chain is plan→variance-from-ledger, tool-availability flip from state presence, and tick systems advancing the new domain — each traced to a live caller above.
