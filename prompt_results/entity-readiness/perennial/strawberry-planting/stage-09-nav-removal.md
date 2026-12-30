# Stage 9 — NAV, value and removal

## Scope

Verify `perennialBlockValueCents = max(1, round(acres ×
establishmentCostCentsPerAcre × costFactor))`, that the block structure
contributes to `computeNav` undepreciated, and that `removeBlock` removes
exactly that structure and credits `salvageValueCents` once. Flag the
documented-but-false claim that salvage is age-based: source has no age term.

## Design intent (docs)

`lat.md/scoring.md` L19–23: structures carry `fullResaleValueCents` and a
single condition write-down; `computeNav`'s structures bucket contains perennial
blocks. `lat.md/crops.md` L146: established blocks contribute to NAV and can be
removed to release capital. `lat.md/invariants.md` L23: block invariants.

## Trace

- **Value formula:** `perennialBlockValueCents(field, cropId, trainingSystem)`
  (`engine/perennial-blocks.ts` L278–292) = `max(1, round(acres ×
  establishmentCostCentsPerAcre × costFactor))`; strawberry 600,000¢/acre.
- **Establishment structure:** `establishBlock` appends
  `{ id: blockStructureId(fieldId) = 'PERENNIAL-<fieldId>', condition: 100,
  resaleValueCents: perennialBlockValueCents(...) }` (L273–276, L480–492).
  No `fullResaleValueCents` is set, so `structureNavBasisCents` returns the
  recorded resale (undepreciated) (`scoring.ts` L458–467).
- **NAV contribution:** `computeNav` (`scoring.ts` L1141) → `collectRawSums`
  sums `state.structures[].structureNavBasisCents` into `structures`
  (L884–889) and `environmentalQualityBreakdown` adds a condition write-down
  only if `fullResaleValueCents` exists (none for the block; L596+).
- **Removal tool:** `remove_perennial_block` (order 150.7, phase `M/A/E`),
  registry `perennial-blocks.ts` L533–578 → `removeBlock(state, fieldId,
  clock)` (`engine/perennial-blocks.ts` L1324–1463).
- **Removal path:**
  - `NO_PERENNIAL_BLOCK` / `UNKNOWN_FIELD` / `UNKNOWN_PRODUCT`;
  - structure missing → `UNKNOWN_STRUCTURE` (L1340–1350);
  - lien guard on structure id → `SALE_REQUIRES_LIEN_RELEASE` with
    `enablingTool: 'pay_off_lien'` (L1351–1365; `lender.ts` L912–917);
  - `carriedSalvageCents = max(0, structure.resaleValueCents)` (L1374);
  - same-year harvest charge: if block established and harvested in the same
    crop year, `salvageValueCents = 0` (L1379–1389);
  - removes `perennialBlock` from the field, appends a bounded `fieldHistory`
    row (crop id + disease), sets `lastPerennialRemovalYearIndex` (L1391–1415);
  - if salvage > 0 posts `cash` debit / `equipment` credit once (L1416–1432);
  - filters out the `PERENNIAL-<fieldId>` structure and recomputes cash
    (L1434–1446).
- **Reported fields:** `salvageValueCents`, `salvageBasis: 'structure-resale'`,
  `navBasisCents`, `removalHaircutCents`, `sameYearRemovalChargeCents`,
  `removedStructureId`, `removedDiseasePct` (L1448–1461). Preview mirrors the
  same math (`perennialBlockRemovalPreview` L1791–1833).
- **Age term / "age-based salvage":** no age term exists in
  `removeBlock`/preview; the tool description explicitly says "(no age
  adjustment)" (registry L540–544). No current `lat.md` or source text claims
  age-based salvage → the documented-but-false claim is **not confirmed**.
- **Invariants / persistence:** block checks in `invariants-extra.ts`
  L582–598; field history bounded `.slice(-4)`.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Value formula | L278–292 | source-verified |
| Structure at condition 100, resale = value | L480–492; `blockStructureId` L273 | source-verified |
| Structure enters `computeNav` structures bucket undepreciated | `scoring.ts` L458–467, L884–889, L1141 | source-verified |
| Removal requires the structure (`UNKNOWN_STRUCTURE`) | L1340–1350 | source-verified |
| Lien-guarded removal with `pay_off_lien` | L1351–1365; `lender.ts` L912–917 | source-verified |
| Salvage = carried structure resale, once | L1374, L1416–1432 | source-verified |
| Same-year harvest zeroes salvage | L1379–1389 | source-verified |
| No age term; "no age adjustment" description | L1324–1463; registry L540–544 | source-verified |
| Age-based salvage claim absent from current docs | `rg` over `lat.md`, `README`, `CHANGELOG` | source-verified (not confirmed) |

## Gate checklist

- Exposed: PASS.
- Reachable: PASS after establishment.
- Executed: PASS — structure + block removed, ledger posts once.
- Effective: PASS — NAV loses the structure; cash gains salvage.
- Observable: PASS — preview and removal data fields.
- Failure modes: missing structure / lien refused non-destructively.

## Outcome

**Functional** with no age term. Finding F-10 (NAV/salvage basis has no age
depreciation and the prompt's age-based salvage claim is not present). Evidence
class: `source-verified`. Runtime: not re-probed.

