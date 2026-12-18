# Stage 9 — NAV, value and removal

Result: **fully functional in value flow** (source-verified). The NAV/resale
split carried as a historical lead is **resolved in net NAV terms**; a localized
label defect remains (PG-07), and the "age-based salvage" claim is false (PG-08).
Not runtime-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `remove_perennial_block`, order 150.7, `field_work`, phase `M/A/E`, closed schema with field id + `dry_run`; `get_perennial_status` publishes salvage and cost. | source-verified |
| Reachable | Requires a block and its `PERENNIAL-<fieldId>` structure; lender release required if pledged. | source-verified |
| Executed | `removeBlock` → structure filter + history row + optional single ledger posting. No work order. | source-verified (dispatcher not probed) |
| Effective | Removes exactly the block structure, credits worn resale once, leaves a bounded disease/history row. | source-verified |
| Observable | Result data `salvageValueCents`, `salvageBasis`, `navBasisCents`, `removalHaircutCents`, `sameYearRemovalChargeCents`, `removedStructureId`, `removedDiseasePct`. | source-verified |
| Settled/durable | `lastPerennialRemovalYearIndex` and field history persist; cash from ledger. | source-verified |
| Repeatable | A second removal → `NO_PERENNIAL_BLOCK`; replant blocked the same year by `lastPerennialRemovalYearIndex`. | source-verified |

## Complete trace

- **Value.** `engine/perennial-blocks.ts#perennialBlockValueCents` (`:279-292`)
  = `max(1, round(acres × establishmentCostCentsPerAcre × costFactor))`;
  grape `open_center` on 1 ac = 2,200,000¢; `pergola` = 2,596,000¢.
  `establishBlock` stamps this as both the `equipment` debit and the structure's
  `resaleValueCents` at condition 100 (`:435-487`).
- **NAV.** `engine/scoring.ts#structureNavBasisCents` (`:430-437`) reads
  `fullResaleValueCents` when stamped, else `resaleValueCents`;
  `#structureWriteDownCents` (`:439-458`) returns `resale − full` (or 0 when no
  full basis and condition > 0). `computeDetailedNav` sums the first into
  `structures` (`:790-796`) and the second into `environmentalQuality`
  (`:569-577`, `:857`). `assembleNav` preserves negative write-downs in both
  bases (`:929-942`). Therefore **net NAV for a grape structure = current
  structure resale** (full basis in `structures`, write-down in
  `environmentalQuality`), and forced NAV = resale × 0.5 via
  `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` (`:1057`).
- **Removal.** `#removeBlock` (`:1325-1463`): unknown field → `UNKNOWN_FIELD`,
  no block → `NO_PERENNIAL_BLOCK`, unknown profile → `UNKNOWN_PRODUCT`,
  missing structure → `UNKNOWN_STRUCTURE`, pledged structure →
  `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`.
  `carriedSalvageCents = max(0, structure.resaleValueCents)`;
  `sameYearRemovalChargeCents` zeroes salvage when the block was established
  and harvested in the same year; one `cash` debit / `equipment` credit posts
  only when salvage > 0. `structures` filter removes exactly that id.
- **Convergence.** NAV net basis and removal salvage are the *same* persisted
  `resaleValueCents` — so the prior PG-02 "full NAV vs worn resale" mismatch is
  **resolved since the prior audit** (source-verified arithmetic). The
  `navBasisCents` field in the removal result still reports the undepreciated
  `fullResaleValueCents ?? resaleValueCents` (`:1376-1380`), so that label is
  misleading (PG-07).
- **Age claim (PG-08).** There is no age term in `removeBlock` salvage; the
  tool description itself says "no age adjustment"
  (`tools/registry/perennial-blocks.ts:513`). Current `lat.md/` documents do not
  claim age-based salvage; the claim survives in the audit prompt and earlier
  report files (historical).
- **Night wear.** `machinery.ts#applyStructureConditionWrite` (`:540-552`)
  stamps `fullResaleValueCents` and recomputes resale; used by structure wear
  so a damaged-basis repair cannot mint NAV.
- **Invariants/observation.** `get_perennial_status` reports `salvageValueCents`
  from the live structure (`:639-641`) and separate realizable/establishment
  figures (`:642-668`).

## Defects

- PG-07 (Low): `navBasisCents` mislabels the full-condition basis as NAV basis.
- PG-06 (Medium): the same status/alert payload compares a realizable value that
  ignores the training yield factor against an establishment cost that includes
  the cost factor.

## Regressions

- Positive (not run): a worn grape structure at resale R contributes R net to
  holding NAV, and `removeBlock` credits exactly R once and removes one structure.
- Negative (not run): pledged structure or missing structure refuses with no
  cash movement; a second removal refuses; establish+harvest+remove in one year
  credits zero salvage.
