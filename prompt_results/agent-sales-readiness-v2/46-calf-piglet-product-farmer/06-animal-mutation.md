# Stage 6 — Animal mutation

Question: does the sale remove the correct animals from the correct species cohort?

## What works

- **source-verified** When head removal is requested for a matching cull product, the sale finds the herd whose `speciesId === productSpecies` and whose head >= removed head (`registry-livestock-sales.ts:1355-1375`), removes head and book value, appends a herd sale movement, and drops the herd when empty (`:1430-1480`).
- **source-verified** An unmapped species (`null`) yields no herd and `headRemoved = 0`, so nothing is removed for an unknown product.
- **source-verified** `cull-cow` can draw from dairy or beef through `speciesIdsForLivestockProduct`, and the gate checks the selected herd.
- **source-verified** The processor pickup is scheduled against the same herd id.

## What is broken

- **source-verified** The herd search picks the *first* matching species with enough head; with two swine herds it may remove from the wrong one (no `herdId` selection on this path, contrary to the processor tool).
- **source-verified** If no herd has enough head, `headRemoved` silently becomes 0 and the sale proceeds as a product-only sale (no refusal), which can hide a failed animal removal.

Fix: accept `herdId` and refuse when requested head cannot be removed, instead of silently zeroing.
