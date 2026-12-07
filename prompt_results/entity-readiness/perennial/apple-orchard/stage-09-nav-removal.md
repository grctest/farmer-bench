# Stage: NAV, value and removal

Verdict: **Partially functional**

The block is a NAV-bearing structure and removal is the capital exit, with defensive gaps.

| Claim | Source symbol | Gate | Evidence |
|---|---|---|---|
| value = max(1, round(acres*est*costFactor)) | `#perennialBlockValueCents` (251-264) | Settled | source-verified |
| structure contributes to `computeNav` at resale (condition 100 -> no write-down) | `scoring.ts#computeNav` (584-592), `#structureNavBasisCents` (279-287), `#structureWriteDownCents` (290-305) | Settled | source-verified |
| removal credits structure resale once | `#removeBlock` (1193-1268) | Settled | source-verified |
| no age term in salvage | 1210-1213 | Settled | source-verified |

Trace: establishment capitalises 1,800,000c/ac into `equipment` and a structure with resale equal to that cost; `computeNav` sums structure resale (no `fullResaleValueCents` on this record, condition 100, so zero write-down). `remove_perennial_block` deletes exactly `PERENNIAL-<fieldId>`, appends a bounded field-history row, credits cash and debits equipment by `structure.resaleValueCents`, and returns `salvageBasis: 'structure-resale'`. There is no age term: the prompt's premise of a documented age-based salvage claim was searched for in lat.md/README/CHANGELOG and is not present, so it is not reproducible and is not reported as a source defect. The comment at 1210-1213 claims the resale was already written down by nightly wear, but no code wears `PERENNIAL-` structures, so salvage always equals the undepreciated establishment value (finding L-08). If the structure is missing, removal silently credits 0 and no invariant ties block presence to structure presence (finding L-04).
