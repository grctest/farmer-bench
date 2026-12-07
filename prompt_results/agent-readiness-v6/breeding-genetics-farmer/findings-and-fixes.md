# Findings and fixes — breeding and genetics farmer

Ranked Critical / High / Medium / Low. All findings are **source-verified**.

---

## BG-01 — Pair inbreeding is shadowed by an individual's recorded coefficient

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#selectMatings`
  (`src/farmbench/engine/livestock-genetics.ts:322-326`); same pattern in
  `#resolveCalvingGenetics` (`:538-545`).
- **Why:** `sire.inbreedingPct ?? dam.inbreedingPct ?? inbreedingForPair?.(sire, dam) ??
  inbreedingCoefficient(...)` uses an **individual's** own coefficient as the expected
  inbreeding of the **offspring**, and `??` only skips `null`/`undefined`. A sire recorded
  at `0` therefore forces the pair estimate to `0`, ignoring the dam and the pedigree
  calculation; a sire at `5` hides a closer dam relationship. `resolveCalvingGenetics`
  likewise takes `max(sireRecord.inbreeding, damRecord.inbreeding)` as the calf's
  inbreeding.
- **Exact fix:** always compute the pair estimate first
  (`inbreedingForPair?.(sire.id, dam.id) ?? pedigreeInbreedingPct(records, sire.id,
  dam.id)`), and only add an individual's coefficient as a separate diagnostic field.
  For calving, derive offspring inbreeding from the sire/dam pedigree, not from the
  parents' own coefficients.
- **Positive regression:** a sire recorded at 0% and a dam that shares a grandsire yields a
  non-zero pair inbreeding and may be rejected at the 6.25% ceiling.
- **Negative regression:** unrelated animals with recorded non-zero individual coefficients still produce a 0% pair estimate.

---

## BG-02 — Dairy yield multiplier only rewards positive merit

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#dairyPeakYieldKgForHerd`
  (`src/farmbench/engine/livestock-genetics.ts:848-859`).
- **Why:** `if (herdEpd <= 0) return base;` means a herd with below-reference milk EPD produces
  exactly the base yield instead of the documented ±10% band's lower half. Genetics can only
  raise production, never lower it, so a low-merit herd is over-valued and selection pressure is
  one-sided.
- **Exact fix:** remove the early return for `herdEpd <= 0` and let
  `factor = clamp(1 + cap * (herdEpd/reference - 1), 1-cap, 1+cap)` apply symmetrically;
  keep the `reference <= 0` guard.
- **Positive regression:** a herd at half the reference EPD yields `base * 0.95`, not `base`.
- **Negative regression:** a herd at the reference EPD still yields exactly `base`.

---

## BG-03 — Genetics book-value premium sums incommensurate EPD units

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#geneticsBookValueAdjustment`
  (`src/farmbench/engine/livestock-genetics.ts:739-763`).
- **Why:** `epdTotal` adds every EPD number (birth weight in lb, milk in lb, marbling score,
  calving ease) into one scalar for both the reference animals and the herd, then compares
  the totals. Traits with larger numeric ranges dominate, and a pound of weaning weight is
  treated as one unit of the same thing as a marbling score. The resulting premium is not a
  meaningful genetic merit measure.
- **Exact fix:** compute a selection index with the enterprise's `DEFAULT_SELECTION_GOALS`
  weights after converting each trait to a common unit (`epdKg` for weights), then compare
  herd index to reference index.
- **Positive regression:** a herd with high weaning weight but low marbling gets a premium that matches the weighted index difference.
- **Negative regression:** a herd equal to the reference earns 0% premium.

---

## BG-04 — Herd-structure projection ages replacement animals into an existing cohort

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure`
  (`src/farmbench/engine/livestock-genetics.ts:408-431`);
  `#replacementPressureView` (`:679-698`).
- **Why:** each loop ages every cohort by one year before adding replacements to
  `cohorts[0]`, so newborn replacements are recorded at the youngest existing cohort's
  **aged** year instead of age 0. `replacementPressureView` also uses one `herd.ageDays`
  for every cohort. The projection is advisory (no live tick caller), but it overstates the
  age of replacements and thus their near-term cull value.
- **Exact fix:** insert replacements as a new `{ ageYears: 0, head: replacements }` cohort
  (merging with an existing age-0 cohort if present), and derive each cohort's age from
  its own persisted data rather than the herd scalar.
- **Positive regression:** with a single age-3 cohort, the year-1 snapshot contains an
  age-0 cohort of replacements and an age-4 cohort, not age-4 replacements.
- **Negative regression:** with zero cull rate the projection is unchanged across years.
