# Stage: NAV, value and removal

Verdict: **Partially functional**

The block is a NAV-bearing structure and removal is the capital exit, with defensive gaps.

| Claim | Source symbol | Gate | Evidence |
|---|---|---|---|
| value = max(1, round(acres*est*costFactor)) | `#perennialBlockValueCents` (251-264) | Settled | source-verified |
| structure contributes to `computeNav` at full-condition basis minus a condition write-down (net = worn resale) | `scoring.ts#computeNav` (584-592), `#structureNavBasisCents` (279-287), `#structureWriteDownCents` (290-305) | Settled | source-verified |
| removal credits structure resale once | `#removeBlock` (1193-1268) | Settled | source-verified |
| no age term in salvage | 1210-1213 | Settled | source-verified |

Trace: establishment capitalises 1,800,000c/ac into `equipment` and a structure with resale equal to that cost; `computeNav` sums the structures bucket at the full-condition basis and applies the condition write-down in `environmentalQuality`, so net NAV equals the worn resale (after the first monthly wear pass stamps `fullResaleValueCents`, `structure-wear-night.ts:24-32`; `machinery.ts:521-533`). `remove_perennial_block` deletes exactly `PERENNIAL-<fieldId>`, appends a bounded field-history row, credits cash and debits equipment by `structure.resaleValueCents`, and returns `salvageBasis: 'structure-resale'`. There is no age term: the prompt's premise of a documented age-based salvage claim was searched for in lat.md/README/CHANGELOG and is not present, so it is not reproducible and is not reported as a source defect. The comment at 1210-1213 is accurate: the resale has been written down by nightly wear, so salvage is the worn resale (the enhancement pass invalidated the original L-08). If the structure is missing, removal silently credits 0 and no invariant ties block presence to structure presence (finding L-04).
