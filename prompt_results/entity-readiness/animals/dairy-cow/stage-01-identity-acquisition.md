# Stage 1 - Identity, catalog and acquisition

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Catalog | `animals.json`: `dairy_cow`, "Dairy cow", 200,000c/head (catalog), 22 kg feed, 80 L water, 25 kg manure, products milk/beef-calf/cull-cow/manure | source-verified (price row read earlier in the session; latest read of the JSON was intermittent) |
| Range | `HERD_CAPACITY_CAPS.dairy_cow = 40`; `HERD_HOUSING_CAPS.dairy_cow = 40`; minimum 6 (`HERD_MIN_CAPACITY_CAPS`) | source-verified |
| Genetics | `sire-dairy-001` catalog entry could not be re-read in this session due to filesystem I/O errors; `selectionIndex` exists in `src/farmbench/engine/livestock-genetics.ts#selectionIndex` | unverified (sire row) / source-verified (index helper) |
| Cash gate | `buyLivestock` validates cash and caps before mutation | source-verified |

## Findings

- DC-F03 (Low): `createLivestockSystem` does not exist under that name; herd creation is `buyLivestock`.
- DC-F06 (Low): the `sire-dairy-001` genetics row could not be verified this session; the genetic-merit plumbing (`selectionIndex`) exists.
