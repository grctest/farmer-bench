# Stage 09 - NAV, value and removal

Verdict: **Partially functional**. Value, removal salvage, single posting and the structure-sale gate are consistent, but the published `structures` NAV bucket carries the full-condition basis while the block's realizable exit is worn resale; the offsetting write-down lives in another bucket (M-05). One Low: no block<->structure invariant (L-05).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `remove_perennial_block` (`registry/perennial-blocks.ts:437`), order 150.7 (`:435`); status salvage (`:544-547`). |
| Reachable | pass | Needs a block and structure. |
| Executed | pass | `removeBlock` (`perennial-blocks.ts:1339-1467`): structure (`:1352-1364`), lien (`:1365-1382`), salvage (`:1383-1396`), history (`:1397-1422`), posting (`:1423-1442`), filter (`:1449-1451`). |
| Effective | partial | `perennialBlockValueCents` (`:280-293`), structure resale `:487`, `computeNav` `scoring.ts:824-830`; the structures bucket publishes full basis, not resale (M-05). |
| Observable | pass | Removal data (`:1457-1466`); status salvage (`registry/perennial-blocks.ts:544-547`). |
| Settled | pass | One cash/equipment posting for positive salvage (`:1423-1442`); zero posts nothing; cash re-read (`:1452-1455`); structure removed once (`:1449-1451`). |
| Repeatable | pass | Same-year replant guard (`:1418-1421`, `:419-424`); a block established and harvested in the same year is charged its whole salvage so the in-year cycle cannot refund capital (`:1387-1396`). |

## Trace

- Value: `perennialBlockValueCents` (`:280-293`); strawberry 600,000c/acre (`:194`).
- Structure: `blockStructureId` (`:275-277`), `:481-488`.
- NAV: `scoring.ts:449-481`, `:824-830`, `:1063-1069`, `:1116-1138`.
- Wear: `structure-wear-night.ts:15-53`; `machinery.ts:574-586`.
- Removal: `perennial-blocks.ts:1339-1467`, salvage `:1386`.
- Sale gate: `registry/structures.ts:56-82`.
- Invariants: `invariants-extra.ts:197-203`, `:513-529`.

## M-05 confirmed at bucket level (the NAV/salvage basis gap)

- `collectRawSums` prices `structures` with `structureNavBasisCents` (`scoring.ts:824-830`), which returns `fullResaleValueCents` when stamped (`:453-460`).
- `environmentalQualityBreakdown` adds `structureWriteDownCents = resale - full` to a separate bucket (`:607-611`, `:462-481`).
- `remove_perennial_block` credits worn `structure.resaleValueCents` (`perennial-blocks.ts:1386`).
- `computeNav(...).total` reconciles to resale, so total NAV is not overstated; but a consumer of the published `structures` component alone sees the undepreciated basis while the block status reports the worn salvage. The mismatch is real at bucket level.

## Checked and cleared

- **Age-based salvage**: not reproduced; no age term (`:1387-1396`), registry says "(no age adjustment)" (`registry/perennial-blocks.ts:441-442`); no doc claim found.

## Findings

- **M-05** (Medium): full-basis structures bucket vs worn removal salvage.
- **L-05** (Low): missing block<->structure invariant.

## Not verified

- Runtime NAV numbers: **runtime not re-probed**.
