# Stage 9 — NAV, value and removal

## Scope

Verify `perennialBlockValueCents` =
`max(1, round(acres × establishmentCostCentsPerAcre × costFactor))`, that the
block structure contributes to `computeNav`, and that `removeBlock` removes
exactly that structure and credits `salvageValueCents` once. Check the
documented-but-false age-based salvage claim.

## Design intent (docs)

`lat.md/crops.md` L144–150: established blocks contribute to NAV and can be
removed to release capital. `lat.md/scoring.md` L23: structures (including
perennial blocks) are priced by `fullResaleValueCents` plus the condition
write-down.

## Trace

- **Value:** `perennialBlockValueCents`
  (`src/farmbench/engine/perennial-blocks.ts` L278–289) =
  `max(1, round(field.acres × profile.establishmentCostCentsPerAcre × trainingCostFactor))`.
  For apple open_center at 1 acre: 1,800,000¢.
- **Structure at establish:** `id = PERENNIAL-<fieldId>`, `condition: 100`,
  `resaleValueCents = perennialBlockValueCents(...)` (L480–488).
- **NAV:** `computeNav` (`src/farmbench/engine/scoring.ts` L884–895) sums
  `structureNavBasisCents(structure)` (L458–465) across `state.structures`;
  `structureWriteDownCents` (L467–487) is added through
  `environmentalQualityBreakdown` (L600–603) and `computeNav` includes
  `environmentalQuality` (L1022–1060). Because `structuresWearNight`
  (`finance/structure-wear-night.ts` L15–33) reduces every structure by 0.5
  condition points every 30th day, the effective holding NAV is the
  condition-adjusted resale, not the full establishment cost (FY-APP-01).
- **Removal:** `removeBlock`
  (`src/farmbench/engine/perennial-blocks.ts` L1324–1461):
  - `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT` guards (L1328–1345).
  - Structure must exist else `UNKNOWN_STRUCTURE` (L1346–1355).
  - `lienSaleGuard(applications, structureId)` → `SALE_REQUIRES_LIEN_RELEASE`
    with `enablingTool: 'pay_off_lien'` (L1357–1367).
  - `salvageValueCents = max(0, structure.resaleValueCents) −
    sameYearRemovalChargeCents`; the same-year charge applies only for a
    harvest in the establishment year (L1369–1389).
  - Removal deletes exactly the `PERENNIAL-<fieldId>` structure via
    `filter(id !== structureId)`, clears `perennialBlock`, appends a bounded
    field-history row (`cropId`, `yearIndex`, `yieldPerAcre: 0`,
    `diseasePressurePct`), and stamps `lastPerennialRemovalYearIndex`
    (L1390–1441).
  - One ledger posting when salvage > 0: `cash` debit / `equipment` credit
    (L1416–1441); cash recomputed.
  - Return data: `salvageValueCents`, `salvageBasis: 'structure-resale'`,
    `navBasisCents`, `removalHaircutCents`, `sameYearRemovalChargeCents`.
- **Age-based salvage claim:** no age term exists in `removeBlock`; the tool
  description says "(no age adjustment)" (registry L539–542). No current doc
  claims age-based salvage, so there is no live documentation defect. Salvage
  does fall with structure wear (condition), not with block age.
- **Preview:** `perennialBlockRemovalPreview` (L1791–1826) mirrors the same
  arithmetic for the block card so the agent can see the exit value before
  committing.
- **Post-removal stale structure:** `filter` removes the id; invariant checks
  and status reads tolerate its absence (`UNKNOWN_STRUCTURE` if a later removal
  is attempted without a structure).

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Value formula | `perennial-blocks.ts` L278–289 | source-verified |
| Structure condition 100 + resale at establish | L480–488 | source-verified |
| Structure contributes to NAV (with condition adjustment) | `scoring.ts` L458–487, L884–895, L1022–1060 | source-verified |
| Monthly structure wear affects the block | `structure-wear-night.ts` L15–33 | source-verified |
| Removal deletes exactly one structure and credits once | L1346–1441 | source-verified |
| Lien block on removal | L1357–1367 | source-verified |
| No age term; salvageBasis structure-resale | L1356, L1369–1389, L1452–1459 | source-verified |
| No age-based salvage documentation claim | `rg` across docs/src | source-verified |

## Gate checklist

- Exposed: PASS (`remove_perennial_block` M/A/E).
- Reachable: PASS.
- Executed: PASS.
- Effective: PASS — single removal, single cash posting.
- Settled: PASS — structure removed from NAV, capital released at carried
  resale.
- Divergence: NAV is **not** undepreciated once monthly wear runs (FY-APP-01).

## Outcome

**Partially functional** for the NAV description: removal mechanism is correct,
but the "undepreciated" NAV expectation is not what current source does.

Evidence class: `source-verified`. Runtime: not re-probed.

