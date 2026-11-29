# Stage 8 — Products and quality grading

**Verdict: mostly functional (source-verified); L-F2/L-F5.** Eggs, spent hens and manure are graded from persisted state; the observation's egg figure and molt forecast are the gaps.

| Claim | Evidence | Source |
|---|---|---|
| Integer dozens from daily count | source-verified | `livestock-tick-helpers.ts#productUnitsPerHead:477`, `species-husbandry.ts#collect_eggs:233` |
| Range 1.12 premium | source-verified | `housing.ts#eggPremiumMultiplierFor` |
| Grade persisted on lot | source-verified | `livestock-processing.ts#processorDeliveryAcceptance`, lot grade field |
| Withdrawal blocks premium egg | source-verified | `livestock-health.ts#withdrawalTicksRemaining`, sale gate |
| Observation dailyOutput constant | **partial** | `livestock-depth.ts:428-463`, `observe-alerts.ts:2166` (L-F2) |
| No days-to-molt in observation | **partial** | `tools/registry/poultry.ts:238-249` has status fields only (L-F5) |

No runtime probe.
