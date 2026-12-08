# Stage: NAV, value and removal

Verdict: **Partially functional**

The block is a NAV-bearing structure and removal is the capital exit, with defensive gaps.

| Claim | Source symbol | Gate | Evidence |
|---|---|---|---|
| value = max(1, round(acres*est*costFactor)) | `#perennialBlockValueCents` (251-264) | Settled | source-verified |
| structure contributes to `computeNav` at resale (basis plus condition write-down; after monthly wear condition < 100 and `fullResaleValueCents` is stamped) | `scoring.ts#computeNav` (584-592), `#structureNavBasisCents` (279-287), `#structureWriteDownCents` (290-305), `environmentalQualityBreakdown` (364-372) | Settled | source-verified |
| removal credits structure resale once | `#removeBlock` (1193-1268) | Settled | source-verified |
| no age term in salvage | 1210-1213 | Settled | source-verified |

Trace: establishment capitalises 1,500,000c/ac into `equipment` and a structure with resale equal to that cost. Enhancement correction (source-verified): the structure does not stay at condition 100 - `structuresWearNight` decrements every structure 0.5/month and rewrites its resale via `applyStructureConditionWrite` (`finance/structure-wear-night.ts:24-32`, `machinery.ts:521-533`, called from `finance-system.ts:173`), which also stamps `fullResaleValueCents`. `computeNav` therefore adds the full basis (`scoring.ts:277-283`) and nets the condition write-down in `environmentalQualityBreakdown` (`:286-299,364-372`), so NAV tracks the worn resale. `remove_perennial_block` deletes exactly `PERENNIAL-<fieldId>`, appends a bounded field-history row, credits cash and debits equipment by `structure.resaleValueCents`, and returns `salvageBasis: 'structure-resale'`. There is no age term: the prompt's premise of a documented age-based salvage claim was searched for in lat.md/README/CHANGELOG and is not present, so it is not reproducible and is not reported as a source defect. The original L-08 claim that no code wears `PERENNIAL-` structures is invalidated by the wear path above: salvage is the wear-adjusted resale, not always the undepreciated establishment value. If the structure is missing, removal silently credits 0 and no invariant ties block presence to structure presence (finding L-04).
