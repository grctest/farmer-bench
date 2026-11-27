# Findings and fixes — breeding and genetics farmer

Severity-ranked. Re-derived from current source; no fix applied; regression scenarios are **proposed**, not executed.

| ID | Severity | Stage | Grounded finding (evidence class) | Exact source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Plan mapping |
|---|---|---|---|---|---|---|---|---|
| BG-14 | High (design) | 7 | No dedicated genetics NAV bucket or counterfactual lane; `scoreFarmRun` reads no EPD/inbreeding field. A partial sale-value path exists via `geneticsBookValueAdjustment` (source-verified + committed-artifact). | `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:148,300`; `lifecycle-drivers-environmental.ts:1589` | Add a published genetics counterfactual (index-selected vs random matings) measuring realized cull/auction premium on seed 3, and label any unpriced multi-year gain `proxy:true` rather than inventing a NAV credit. | Index-selected arm earns a higher cull premium and terminal NAV than random matings within 365 days. | Both arms settle identically because EPDs never reach settlement (guards the existing auction seam). | Product/external-data decision |
| BG-16 | Low | 1,4 | `advancedReproductionAlerts` emits timed-AI due/overdue events without an `enablingTool`, so the resolving tool is not named (source-verified). | `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts:431-466` | Add `enablingTool:'manage_livestock'` plus the `action=breed method=ai` hint (or `transfer_embryo`) to each alert, validated by `validateRegisteredToolReference`. | An overdue protocol alert names the tool that resolves it. | The alert still carries only id/message/severity. | A-series (concurrent, pending) |
| BG-17 | Low | 5 | Prompt-cited `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` is absent; sales route through `manageLivestock`/`sellLivestockProduct` (source-verified). | `src/farmbench/tools/livestock/registry-livestock.ts`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:356` | Re-point audit and docs to the current public symbols. | Cited symbol resolves in the tree. | Audits follow a dead symbol path. | Documentation drift |

## Closed in current source

- BG-07: `donorGeneticsStamp` stamps donor EPDs/inbreeding on embryo-transfer pregnancies (`advanced-reproduction.ts:288-366`).
- BG-15: caller candidates are hypothetical-only in `ledgerBreedingCandidates` (`livestock-genetics.ts:553-607`).
