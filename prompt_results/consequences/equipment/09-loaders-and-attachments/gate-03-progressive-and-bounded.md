# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | repeated construct passes, overload attempts, neglect fuel/service |
| Engine | `application-constraints.ts#loaderOverloadWearUpliftPct` (cap 1), `#loaderTipHazardPct` (cap on overload 2), `machinery.ts#applyMachineWear` (cap 5/pass), `#breakdownHazard` (caps), `infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT`, `#MAX_FLOOD_EXPOSURE_DAMAGE_PCT`. |
| Clamps | explicit per helper |
| Persistence | condition, stamps, defect flags |
| Observation | storm/defect notices |
| Recovery | repair/rework |
| Buyer/disposal gate | condition-priced resale |
| Ledger/NAV | repair once |
| Exact source symbol | `application-constraints.ts#loaderTipHazardPct` |
| Evidence class | source-verified |

**Verdict: PASS.**
