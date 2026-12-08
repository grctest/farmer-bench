# Findings and fixes - 16 test-weight-protein

Ranked. Counts: **Critical 0, High 0, Medium 2, Low 2**.

---

## F16-1 - `harvestGrade` ignores protein

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/harvest.ts:275-297`
- **Re-verified:** `src/farmbench/engine/harvest.ts:275-297`; callers
  `crop-zones.ts:1123` and `crop-quality.ts:2689` (`harvestGradeForCrop`)
  (source-verified). Cross-report note: the sibling
  `13-grain-grade-haircut-farmer` report records the same root cause as F13-5 at
  **Low**; the two reports must not be fixed twice or graded differently. The
  lens here is protein-specific, which argues for Medium, but one severity
  should be chosen in the canonical issue.
- **Why it matters:** The published grain grade is a function of moisture and test
  weight only. Protein changes grade only for barley through the separate
  `maltingGrade` branch (`crop-completion-harvest.ts:759-788`, `:1339-1355`).
  Wheat protein, or barley protein on a field with no `proteinInputs`, never
  moves the grade, so the protein part of the quality-band lens is narrower than
  the docs imply.
- **Exact fix:** Make protein an explicit input to `harvestGradeForCrop`
  (e.g., a `proteinPct` plus a crop band), or document in lat.md that protein is
  malting-barley-only. Prefer the former if protein is meant to price wheat too.
- **Regression scenarios:**
  - Positive: a barley lot with protein 13% (above band) grades `feed`, not `US No. 1`.
  - Negative: a corn lot with any protein value keeps its moisture/test-weight grade.

## F16-2 - The malting premium is not paid at the spot outlet

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `GRADE_DISCOUNTS` `malting: 0` and `'US No. 1': 0`
  (`src/farmbench/engine/grade-discounts.ts:29,33`);
  `MALTING_PREMIUM_CENTS_PER_BU` used only at
  `tools/registry/markets-specialty.ts:1524` and `tools/registry/logistics.ts:1796`
  (`src/farmbench/engine/market-sale-paths.ts:713`).
- **Re-verified:** `grade-discounts.ts:29,33`;
  `market-sale-paths.ts:713`; `markets-specialty.ts:1524-1557`;
  `logistics.ts:1794-1808` (premium rides the per-unit price into `sellSpotLot`)
  (source-verified). Caller list corrected: `MALTING_PREMIUM_CENTS_PER_BU` is
  also read by `tools/registry/quotes.ts:376` in `get_quality_schedule` - a
  read-only schedule whose result sets `enablingTool: 'sell_spot'`
  (`quotes.ts:399`), which implies the premium is available at spot when it is
  not.
- **Why it matters:** A malting lot sold through `sell_spot` earns no premium over
  a feed-free No. 1 lot; the advertised 150c/bu malting premium only exists on
  contract/channel paths. An agent optimizing protein and selling spot sees no
  reward.
- **Exact fix:** Add a state-derived malting premium to the spot settlement
  (inside `settledLotPriceCents`, gated on a persisted malting grade and band),
  or have observation explicitly say the premium requires a contract.
- **Fix assessment: Needs improvement.** Adding the premium inside
  `settledLotPriceCents` would regress the logistics/elevator path, which
  already adds `MALTING_PREMIUM_CENTS_PER_BU` on top of the settled price
  (`logistics.ts:1794-1808`) - the lot would be paid twice. Add it at a
  spot-only layer, or move the premium into the shared reader and delete the
  logistics addition in the same change. Also update `get_quality_schedule`'s
  enabling tool/text (`quotes.ts:376,399`).
  - Negative regression to add: a malting barley lot settled through the
    logistics path pays the premium exactly once. 
- **Regression scenarios:**
  - Positive: a malting-grade barley lot at spot realizes at least the contract premium or a clear notice says why not.
  - Negative: a feed lot never receives the malting premium.

## F16-3 - Protein is not persisted on the lot, only inside `harvestReport`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** written `src/farmbench/engine/crop-completion-harvest.ts:1383-1385`;
  read via fallback `src/farmbench/engine/market-sale-paths.ts:200`
- **Re-verified:** `crop-completion-harvest.ts:1383-1385,1467`;
  `market-sale-paths.ts:200`; `harvestToInventory` (`harvest.ts:811-968`) does
  not emit a protein field; `InventoryLotState` has no `proteinPct` member
  (`state/storage-state.ts:80-81` declares only `moisturePct`/`testWeight`)
  (source-verified). Corrected detail: direct `lot.proteinPct` reads only work
  through structural typing (e.g. `harvest.ts:1003`,
  `market-sale-paths.ts:200`); the field is absent from the persisted lot
  schema, so the fix needs a schema addition, not just a stamp.
- **Why it matters:** Tools that read `lot.proteinPct` directly get `null`; only
  callers that know the report fallback see the value. This is fragile as more
  readers are added.
- **Exact fix:** Stamp `proteinPct` on the minted lot in `harvestToInventory`
  (`harvest.ts:811`) and keep the report copy for provenance.
- **Improved fix:** Add `proteinPct?: number | null` to `InventoryLotState`
  (`state/storage-state.ts`) and to the `harvestToInventory` output, then update
  the invariant/round-trip tests; the report copy stays for provenance.
- **Regression scenarios:**
  - Positive: `lot.proteinPct` equals `harvestReport.proteinPct` after harvest.
  - Negative: a lot with no protein report stays `undefined` rather than 0.

## F16-4 - Stale reference: `barleyProteinPctFromNitrogen` is in `crop-nutrients.ts`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/crop-nutrients.ts:132`;
  `crop-completion.ts` does not define it (it is imported by
  `crop-completion-harvest.ts:40`).
- **Re-verified:** `src/farmbench/engine/crop-nutrients.ts:132`; imported at
  `crop-completion-harvest.ts:40`, also used by `crop-operations.ts:607` and
  `observability.ts:709,2124` (source-verified).
- **Why it matters:** Misdirects reviewers of the protein path.
- **Exact fix:** Update the prompt/lat citation to
  `crop-nutrients.ts#barleyProteinPctFromNitrogen`.
- **Regression scenarios:**
  - Positive: grep resolves the definition to `crop-nutrients.ts`.
  - Negative: no second definition exists elsewhere.

## New findings (enhancement pass)

## NEW-01 - `get_quality_schedule` reports the US No. 1 rate as the "default" discount

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/quotes.ts:374`
  (`defaultDiscountRate: canonicalGradeDiscountRate('US No. 1')`), versus the
  real unknown-grade fallback `DEFAULT_GRADE_DISCOUNT = 0.05`
  (`src/farmbench/engine/grade-discounts.ts:73`) applied by
  `gradeDiscountRate` (`market-sale-paths.ts:380-382`) and
  `canonicalGradeDiscountRate` (`elevator.ts:333-335`).
- **Why it matters:** `'US No. 1'` is a known grade with a 0% haircut, not the
  default. An agent reading the quality schedule would conclude an unlisted
  grade prices at par, when every helper charges 5%. This is exactly the
  readout the protein/test-weight lens relies on for pre-sale planning.
- **Exact fix:** Publish the actual fallback:
  `defaultDiscountRate: DEFAULT_GRADE_DISCOUNT` (and optionally a separate
  `usNo1DiscountRate`).
- **Regression scenarios:**
  - Positive: `get_quality_schedule` returns 0.05 as `defaultDiscountRate`,
    equal to what `qualityAdjustedPriceCents(1000, 'unlisted_grade')` charges.
  - Negative: the published `gradeDiscounts` table and the US No. 1 rate (0)
    are unchanged.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F16-1 | Confirmed: `harvestGrade` reads only moisture and test weight; protein enters only the barley malting branch. Severity collision with F13-5 (Low) noted. |
| F16-2 | Confirmed: premium paid only on specialty/logistics paths, not spot. Caller list corrected (`quotes.ts:376`); fix needs improvement (would double-pay on logistics if added to the shared reader). |
| F16-3 | Confirmed: protein lives only in `harvestReport`; corrected detail - the lot schema has no `proteinPct` field, so the fix needs a schema addition. |
| F16-4 | Confirmed: `barleyProteinPctFromNitrogen` is defined in `crop-nutrients.ts:132`. |
| NEW-01 | New: Low - quality schedule mislabels the US No. 1 rate as the default discount. |

Counts: **confirmed 4, corrected 0, invalidated 0, new 1**.
Runtime status: the seeded protein price gap remains **needs-runtime**
(not re-probed; no dispatcher probe authorized).
