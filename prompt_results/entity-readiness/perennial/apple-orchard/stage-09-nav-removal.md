# Stage 09 - NAV, value and removal

Verdict: **Partially functional**. Establishment value, NAV inclusion, wear, removal salvage, single posting and the structure-sale occupancy gate are consistent in source, but the published `structures` NAV bucket carries the full-condition basis while removal credits worn resale (M-05). One Low: no invariant ties a block to exactly one PERENNIAL structure (L-05).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `remove_perennial_block` (`registry/perennial-blocks.ts:437`), order 150.7 (`:435`), phase `M/A/E`; `get_perennial_status` publishes structure salvage (`:544-547`, `:585`). |
| Reachable | pass | Requires an established block and its structure. |
| Executed | pass | `removeBlock` (`perennial-blocks.ts:1339-1467`) refuses `UNKNOWN_STRUCTURE` (`:1352-1364`), lien (`:1365-1382`), computes salvage (`:1383-1396`), records history (`:1397-1422`), posts once (`:1423-1442`) and removes the structure (`:1449-1451`). |
| Effective | pass | `perennialBlockValueCents = max(1, round(acres * establishmentCost * costFactor))` (`:280-293`); structure resale is that value at establishment (`:487`); `computeNav` sums structures (`scoring.ts:824-830`). |
| Observable | pass | Removal result reports `salvageValueCents`, `salvageBasis: 'structure-resale'`, `sameYearRemovalChargeCents`, `removedStructureId`, `removedDiseasePct` (`:1457-1466`); status reports salvage (`registry/perennial-blocks.ts:544-547`). |
| Settled | pass | One `cash` debit / `equipment` credit for positive salvage (`:1423-1442`); zero salvage posts nothing; cash re-read from the ledger (`:1452-1455`); structure filtered once (`:1449-1451`). |
| Repeatable | pass | `lastPerennialRemovalYearIndex` blocks same-year re-establishment (`:1418-1421`, `:419-424`); a harvested establishment-year block is charged its whole salvage so establish/harvest/remove cannot refund capital (`:1387-1396`). |

## Trace

- Value: `perennialBlockValueCents` (`perennial-blocks.ts:280-293`).
- Structure creation: `blockStructureId` (`:275-277`), `establishBlock` (`:481-488`).
- NAV: `collectRawSums` structures (`scoring.ts:824-830`); full-condition basis and condition write-down (`:449-481`); raw haircuts are 1 (`:1116-1138`); `computeNav` (`:1063-1069`). Net book value equals `resaleValueCents` because the quality bucket carries `resale - full` exactly.
- Wear: `structuresWearNight` decrements every structure by 0.5 condition every 30 days (`finance/structure-wear-night.ts:15-53`); `applyStructureConditionWrite` recomputes resale from the stamped full basis (`machinery.ts:574-586`).
- Removal: `removeBlock` (`:1339-1467`); salvage from `structure.resaleValueCents` (`:1386`); same-year charge (`:1387-1396`).
- Structure sale gate: `sell_structure` refuses a PERENNIAL structure while its block is live and points to `remove_perennial_block` (`registry/structures.ts:56-82`).
- Invariants: structure ids unique (`invariants-extra.ts:197-203`); block shape (`:513-529`); no block<->structure linkage check.

## M-05 confirmed at bucket level (the NAV basis/resale caveat)

- `collectRawSums` prices the `structures` bucket with `structureNavBasisCents` (`scoring.ts:824-830`), which returns `fullResaleValueCents` when stamped (`:453-460`).
- `environmentalQualityBreakdown` adds `structureWriteDownCents = resale - full` to a separate bucket (`scoring.ts:607-611`, `:462-481`).
- `remove_perennial_block` credits worn `structure.resaleValueCents` (`perennial-blocks.ts:1386`).
- Consequence: `computeNav(...).total` reconciles to resale, so total NAV is not overstated; but a consumer reading the published `structures` component alone sees the undepreciated basis while the block status reports worn salvage. The mismatch is real at bucket level (M-05).

## Checked and cleared (prompt-specified suspicions)

- **Age-based salvage claim**: not reproduced. `removeBlock` has no age term; the only adjustment is the same-year harvest charge (`:1387-1396`), and the registry description explicitly says "(no age adjustment)" (`registry/perennial-blocks.ts:441-442`). No doc in `lat.md/`, `README.md` or `CHANGELOG.md` claims age-based salvage (committed-artifact search).

## Findings

- **M-05** (Medium): full-basis structures bucket vs worn removal salvage (see `findings-and-fixes.md#M-05`).
- **L-05** (Low): no invariant enforces block presence <-> one PERENNIAL structure. See `findings-and-fixes.md#L-05`.

## Not verified

- Runtime NAV numbers on a fixed seed: **runtime not re-probed**.
