# Stage 1 — Orientation (welfare-premium farmer)

**Stage verdict: Fully functional (technical).** Welfare report, herd status and livestock inspect are registered, provider-visible and state-derived; premium multiplier and minimum-standard flag come from the same persisted herd welfare. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_welfare_report` | read | `animalCareToolEntries` `src/farmbench/tools/registry/animal-care.ts` | `herdWelfare`, `farmWelfare`, `farmMeetsWelfareStandard` (`livestock-welfare.ts:208,275`) | — | band, premium, care ages | source-verified |
| `get_herd_status` | read, paged | `foundationToolEntries` | herd/condition/housing state | Night herd tick | care-due reasons | source-verified |
| `manage_livestock action=inspect` | action | `manageLivestock` | state-derived welfare view | — | — | source-verified |

## Complete trace

`welfarePremiumMultiplier` (`livestock-welfare.ts:69`) is used by the readout at :208 and by the live sale paths (`registry-livestock-sales.ts:827`, `livestock-processing.ts:771,854`, `markets.ts:1433`), so the published premium and the settled premium share one authority. `farmMeetsWelfareStandard` gates certification (`certifications.ts:331`) and depth reads (`registry-livestock-depth.ts:532,543,688`) but is not a universal sale gate; individual outlets use the score-based multiplier and `livestockSaleGate`.

## Findings raised in this stage

- None.
