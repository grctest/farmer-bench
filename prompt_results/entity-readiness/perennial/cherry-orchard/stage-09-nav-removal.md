# Stage 09 - NAV, value and removal

Verdict: **Partially functional**. Value, removal salvage, single posting and the structure-sale gate are consistent, but the published `structures` NAV bucket carries the full-condition basis while the block's realizable exit is the worn resale; the offsetting write-down lives in a different bucket (M-05, the tracked CH-06). One Low: no block<->structure invariant (L-05).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `remove_perennial_block` (`registry/perennial-blocks.ts:437`), order 150.7 (`:435`); status salvage (`:544-547`). |
| Reachable | pass | Needs a block and structure. |
| Executed | pass | `removeBlock` (`perennial-blocks.ts:1339-1467`): structure (`:1352-1364`), lien (`:1365-1382`), salvage (`:1383-1396`), history (`:1397-1422`), posting (`:1423-1442`), filter (`:1449-1451`). |
| Effective | partial | `perennialBlockValueCents` (`:280-293`), structure resale `:487`, `computeNav` `scoring.ts:824-830`; the structures bucket publishes full basis, not resale (M-05). |
| Observable | pass | Removal data (`:1457-1466`); status salvage (`registry/perennial-blocks.ts:544-547`). |
| Settled | pass | One cash/equipment posting for positive salvage (`:1423-1442`); zero posts nothing; cash re-read (`:1452-1455`); structure removed once (`:1449-1451`). |
| Repeatable | pass | Same-year replant guard (`:1418-1421`, `:419-424`); establishment-year harvest charge (`:1387-1396`). |

## Trace

- Value: `perennialBlockValueCents` (`:280-293`); cherry 2,000,000c/acre (`:173`).
- Structure: `blockStructureId` (`:275-277`), `:481-488`.
- NAV: `scoring.ts:449-481`, `:824-830`, `:1063-1069`, `:1116-1138`.
- Wear: `structure-wear-night.ts:15-53`; `machinery.ts:574-586`.
- Removal: `perennial-blocks.ts:1339-1467`, salvage `:1386`.
- Sale gate: `registry/structures.ts:56-82`.
- Invariants: `invariants-extra.ts:197-203`, `:513-529`.

## CH-06 confirmed at bucket level

- `collectRawSums` prices the `structures` bucket with `structureNavBasisCents` (`scoring.ts:824-830`), which returns `fullResaleValueCents` when stamped (`:453-460`).
- `environmentalQualityBreakdown` adds `structureWriteDownCents = resale - full` to a separate bucket (`scoring.ts:607-611`, `:462-481`).
- `remove_perennial_block` credits the worn `structure.resaleValueCents` (`perennial-blocks.ts:1386`).
- Consequence: `computeNav(...).total` reconciles to resale (full + (resale - full)), so total NAV is not overstated; but any consumer reading the published `structures` component alone sees the undepreciated basis, and the block card/status reports the worn salvage. The mismatch is real and is the tracked CH-06 caveat; it is a bucket-presentation/hidden-adjustment defect, not a total-NAV mint.

## Checked and cleared

- **Age-based salvage**: not reproduced; no age term (`:1387-1396`), registry says "(no age adjustment)" (`registry/perennial-blocks.ts:441-442`); no doc claim found. CH-F2's corrected description is accurate.

## Findings

- **M-05** (Medium): full-basis structures bucket vs worn removal salvage (CH-06).
- **L-05** (Low): missing block<->structure invariant.

## Not verified

- Runtime NAV numbers: **runtime not re-probed**.
