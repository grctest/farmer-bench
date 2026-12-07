# Stage 8 - Products and grading: none by design

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| No product mapping | `speciesForLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) has no `guardian_dog` case | source-verified |
| No processing path | the dog is not a species in the meat/cull product maps (tables keyed by beef/pork/lamb/etc.) | source-verified |
| No NAV sale value | the 40,000c cost stays a herd asset basis; no product lot can be minted | source-verified |

## Findings

None new. No product path accepts the species, so there is no money mint here.
