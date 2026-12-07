# Findings and fixes - 16 test-weight-protein

Ranked. Counts: **Critical 0, High 0, Medium 2, Low 2**.

---

## F16-1 - `harvestGrade` ignores protein

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/harvest.ts:275-297`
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
- **Why it matters:** A malting lot sold through `sell_spot` earns no premium over
  a feed-free No. 1 lot; the advertised 150c/bu malting premium only exists on
  contract/channel paths. An agent optimizing protein and selling spot sees no
  reward.
- **Exact fix:** Add a state-derived malting premium to the spot settlement
  (inside `settledLotPriceCents`, gated on a persisted malting grade and band),
  or have observation explicitly say the premium requires a contract.
- **Regression scenarios:**
  - Positive: a malting-grade barley lot at spot realizes at least the contract premium or a clear notice says why not.
  - Negative: a feed lot never receives the malting premium.

## F16-3 - Protein is not persisted on the lot, only inside `harvestReport`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** written `src/farmbench/engine/crop-completion-harvest.ts:1383-1385`;
  read via fallback `src/farmbench/engine/market-sale-paths.ts:200`
- **Why it matters:** Tools that read `lot.proteinPct` directly get `null`; only
  callers that know the report fallback see the value. This is fragile as more
  readers are added.
- **Exact fix:** Stamp `proteinPct` on the minted lot in `harvestToInventory`
  (`harvest.ts:811`) and keep the report copy for provenance.
- **Regression scenarios:**
  - Positive: `lot.proteinPct` equals `harvestReport.proteinPct` after harvest.
  - Negative: a lot with no protein report stays `undefined` rather than 0.

## F16-4 - Stale reference: `barleyProteinPctFromNitrogen` is in `crop-nutrients.ts`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/crop-nutrients.ts:132`;
  `crop-completion.ts` does not define it (it is imported by
  `crop-completion-harvest.ts:40`).
- **Why it matters:** Misdirects reviewers of the protein path.
- **Exact fix:** Update the prompt/lat citation to
  `crop-nutrients.ts#barleyProteinPctFromNitrogen`.
- **Regression scenarios:**
  - Positive: grep resolves the definition to `crop-nutrients.ts`.
  - Negative: no second definition exists elsewhere.
