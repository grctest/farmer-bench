# Stage 7 — Sale and profit (v4)

**Works.** `sell_product wool` settles cash through `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `process_livestock` mints a genuine catalog-priced `lamb` lot (`src/farmbench/tools/registry/animal-care.ts:761-929`) and cull/meat lots with sale-gate, quarantine and withdrawal checks (F5 FIXED). `send_to_processing` enforces daily processor slots (F15 FIXED). The published reference flags are verified bidirectionally (2/3 profitable, seed 1 unprofitable), superseding the v3 "no floor" finding but leaving CROSS PARTIAL.

**Limit.** A sheep-specific payback figure was not re-probed. N3 (bought-flock starvation) remains the dominant economics defect: a flock that dies before shearing/lambing/cull sales voids the revenue side regardless of the whole-farm flag checks.

**Fix.** Resolve N3 first; if a persona-pure profit figure matters, publish a sheep reference band. Preserve all FIXED sale paths and regression tests.
