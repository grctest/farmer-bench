# Stage 9 — NAV, value and removal

**Verdict: partially functional.** Evidence class: `source-verified`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `remove_perennial_block` registered once (order 150.7, phase `M/A/E`, required field-id alternative). |
| Reachable | Pass | Requires a live block and its `PERENNIAL-<fieldId>` structure; both disclosed in status. |
| Executed | Pass | `#removeBlock` validates structure and lien, then removes block + structure and posts salvage once. |
| Effective | Pass | NAV structure released; salvage credits cash at structure resale; field history records disease. |
| Observable | Pass | Result publishes `salvageValueCents`, `salvageBasis`, `navBasisCents`, `removalHaircutCents`, `lastPerennialRemovalYearIndex`. |
| Settled | Partial | Cash/equipment salvage posts once, but the wear disposal loss is never posted; `equipment` retains a residual. |
| Repeatable | Pass | Second removal → `NO_PERENNIAL_BLOCK`; same-year re-establishment refused. |

## Complete trace

- **Value identity:** `perennialBlockValueCents` (`engine/perennial-blocks.ts:279–292`) =
  `max(1, round(acres × establishmentCostCentsPerAcre × costFactor))`; used for both the
  establishment ledger cost and the structure `resaleValueCents` (435, 486).
- **Structure id:** `blockStructureId(fieldId) = 'PERENNIAL-<fieldId>'` (274–276).
- **NAV:** `computeNav` sums `state.structures` through `structureNavBasisCents`
  (`scoring.ts:430–437, 790–796`). With no `fullResaleValueCents` stamp the block counts at
  its full `resaleValueCents`. After monthly wear, `applyStructureConditionWrite`
  (`machinery.ts:540–552`) stamps `fullResaleValueCents` and lowers resale;
  `structureWriteDownCents` (`scoring.ts:440–458`) and
  `environmentalQualityBreakdown.structureConditionCents` (569–577, 929–942) offset it so
  effective holding NAV equals the current resale. Thus the earlier "NAV full basis vs
  removal resale" mismatch is effectively resolved; both equal resale at exit.
- **Removal:** `removeBlock` (`engine/perennial-blocks.ts:1325–1463`):
  - Unknown field / no block / unknown product → specific codes.
  - Missing `PERENNIAL-<fieldId>` structure → `UNKNOWN_STRUCTURE` (1344–1350).
  - `lienSaleGuard` on the structure id → `SALE_REQUIRES_LIEN_RELEASE` with
    `enablingTool: 'pay_off_lien'` (1353–1368).
  - `carriedSalvageCents = max(0, structure.resaleValueCents)` (1372); `navBasisCents`
    from `fullResaleValueCents ?? resaleValueCents` (1376–1380).
  - A same-year establishment + harvest zeroes salvage (1384–1390) so establish→harvest→
    remove cannot refund establishment capital (relevant to strawberry, not peach).
  - Removes exactly that structure by id (1443–1445), writes a bounded field-history row
    with `diseasePressurePct` (1402–1410), stamps `lastPerennialRemovalYearIndex`
    (1414).
  - Posts once when `salvageValueCents > 0`: debit `cash`, credit `equipment`
    (1417–1436); cash derived from ledger (1448).
- **No age term:** salvage is `structure.resaleValueCents`; there is no age adjustment.
  The tool description states "(no age adjustment)". The prompt's "documented age-based
  salvage" claim is not present in current non-test docs — recorded as resolved in README.
- **Open defect PP-02 (Medium):** `structuresWearNight`
  (`engine/finance/structure-wear-night.ts:15–32`) lowers every structure's condition and
  resale through `applyStructureConditionWrite` with **no ledger posting**, and
  `applyStructureWeatherDamage` is likewise a pure state write
  (`infrastructure-assets.ts:1307–1365`). `removeBlock` credits only salvage to
  `equipment`, leaving `navBasisCents − salvageValueCents` in the `equipment` asset account
  after the structure is gone. NAV is correct (the write-down is in
  `structureConditionCents`), but the balance-sheet asset basis diverges from NAV and no
  disposal loss is recognised. Exact fix and regressions in `findings-and-fixes.md`.
- **Evidence class:** source-verified for value, NAV convergence, structure release and
  salvage posting; the ledger residual is source-derived. No runtime probe.
