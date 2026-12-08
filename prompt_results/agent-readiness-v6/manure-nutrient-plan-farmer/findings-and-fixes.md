# Findings and fixes — manure and nutrient-plan farmer

Ranked by severity. Counts: **Critical 0 · High 1 · Medium 3 · Low 5** (original: Critical 0 · High 1 · Medium 3 · Low 4).

The manure/nutrient loop is broadly wired; the findings are one enforcement-capacity mismatch and localized compost/helper drift. All are source-verified; none was runtime-probed.

---

## MNP-01 (High, confirmed) — MMP enforcement reads design capacity while applicability and the initial fee use effective AU

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/compliance.ts#fileManureManagementPlan` (`animalUnitCapacity: status.animalUnitCapacity`, line 174) → `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` (`capacity = plan.filings[last].animalUnitCapacity`, lines 653-655, 714-716).
- **Why:** `manureManagementStatus` decides `mmpRequired` and `constructionPermitReviewRequired` from `effectiveAnimalUnits = max(design+storage, herd)` (`engine/manure-management.ts:257-258,315-318`), and the initial fee includes `constructionPermitFeeQuoteCents` from that effective figure. But the filing persists only `animalUnitCapacity` (design+storage), and both the annual late penalty and the construction-review check derive from that persisted value. A herd-only operation (e.g. 1,200 AU of livestock, no catalog CFO facility or storage) is told it needs a permit review and pays the $250 permit fee, yet `latestCapacity` is 0, so `sweepMmpDeadlines` skips the penalty (`if (!(capacity > 0)) continue`, line 655) and the construction review (`mmpConstructionPermitRequired(0)` false, line 716) forever. `mmpCadenceView` repeats the same capacity source (`engine/manure-storage.ts:1252`), so the overdue alert is also 0c.
- **Fix:** Persist both `animalUnitCapacity` and `effectiveAnimalUnits` on `ManureManagementPlanFiling` (it already stores one field); have `sweepMmpDeadlines` and `mmpCadenceView` read `effectiveAnimalUnits` for the fee/penalty/construction thresholds, keeping design capacity for CFO classification text. Do not change the ledger order.
- **Positive regression:** Seed a herd totalling 1,200 AU with no CFO facility/storage; file `mmp_initial`; advance 90+ days past the anniversary grace → `NOTICE-CONSTRUCTION-REVIEW-*` and the 25,000c penalty post exactly once, and an overdue annual year posts `NOTICE-MMP-LATE-<year>` with a non-zero penalty.
- **Negative regression:** Same herd at 400 AU → `mmpRequired` false, no filing fee, no penalty, no construction-review notice.
- **Re-verified:** `src/farmbench/tools/registry/compliance.ts:174`; `src/farmbench/engine/compliance.ts:653-655,714-716`; `src/farmbench/engine/manure-storage.ts:1252` (source-verified). The status object's annual fee is also computed from `effectiveAnimalUnits` (`engine/manure-management.ts:261-262`), which widens the same mismatch.

---

## MNP-02 (Medium, confirmed) — Finished-compost winter gate uses storage-only animal units, not the shared AU authority

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` (`animalUnitCapacity: manureStorageAnimalUnits(state)`, line 1044).
- **Why:** `apply_manure` evaluates the calibrated winter rule from `manureManagementStatus(...).animalUnitCapacity` (design+storage) (`tools/registry/manure.ts:324-330`), and MMP applicability uses `effectiveAnimalUnits`. Compost uses only registered-storage AU, so a confinement with large housing design capacity but no registered storage silently falls back to the broader provisional Dec 21–Apr 1 ban instead of the calibrated snow/frozen split (and vice versa the calibration can be missed). The same compost is manure and should share one AU authority.
- **Fix:** Pass `manureManagementStatus(state, catalog).animalUnitCapacity` (or `effectiveAnimalUnits`) into `manureWinterSpreadAssessment`; thread the catalog through the `apply` action or call `manureStorageAnimalUnits` only as an explicit fallback.
- **Positive regression:** 600 AU housing, no storage, apply compost on a frozen-ground day outside the provisional window → calibrated assessment applies and records `frozen_ground` prohibition.
- **Negative regression:** 300 AU → provisional ban branch only, no calibrated reasons.
- **Re-verified:** `src/farmbench/engine/manure-storage.ts:1038-1051` vs `src/farmbench/tools/registry/manure.ts:324-330` (source-verified).

---

## MNP-03 (Medium, corrected) — Finished-compost setback check omits mitigation inputs and the unknown-distance penalty

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` (setback input, lines 998-1027).
- **Why:** Unlike `applyManure` (`tools/registry/manure.ts:552-569`), the compost path does not pass `field.waterClass`, `field.incorporatedWithin24hSameDate` or `field.permanentVegetatedBufferFt`. `manureSetbackCheck` therefore defaults to the 30 m base water setback, ignoring the calibrated 200 ft high-quality-water and 800 ft Outstanding Iowa Waters classes and the 50 ft mitigated case. Compost near a protected water is under-checked relative to raw manure.
- **Fix:** Mirror the `applyManure` setback arguments from `field` in `applyFinishedCompost` (or extract a shared `fieldManureSetbackCheck(field)` helper used by both).
- **Positive regression:** Field with `waterClass: 'outstanding_iowa_water'` and 100 m to water → breach recorded and efficacy cut.
- **Negative regression:** Ordinary water class at 31 m → no breach.
- **Correction (source-verified):** `waterClass` **is** passed by the compost path (`manure-storage.ts:1008-1026`), so the 200 ft / 800 ft classes are honoured; only `incorporatedWithin24hSameDate` and `permanentVegetatedBufferFt` are omitted (`:998-1027`). Because mitigation only *reduces* the high-quality-water setback (`manure-application.ts:622-627`), omitting it makes the check stricter, not weaker. The genuine under-check is elsewhere: `apply_manure` halves efficacy and records a runoff violation when any of the three distances is unknown (`tools/registry/manure.ts:570-582`), while the compost path applies no such penalty. The fix should therefore add the mitigation inputs *and* the unknown-distance warning/penalty, and not claim a missing water class.

---

## MNP-04 (Medium, confirmed) — Finished compost credits nitrogen twice (amendment credit plus direct manure nutrients)

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` (lines 991, 1056-1088) with `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` and `src/farmbench/engine/agronomy.ts:1363` (`amendmentNitrogenCreditPerTick`).
- **Why:** `applyFinishedCompost` first records a `compost` amendment and then also applies `calculateManureNutrients(finishedKg)` via `applyNutrients`. The amendment record feeds `amendmentNitrogenCredit` (18 kg/ha for compost), `amendmentUptakeFactor` (1.04) and `amendmentWaterFactor` (1.08) into the growing crop every tick, while the direct application adds the windrow's N/P/K to the soil for the same material. The same compost is therefore credited in two independent nutrient paths (and the second windrow applied to a field on the same day reuses the idempotent amendment branch while still applying nutrients, MNP-08).
- **Fix:** Add an option to `applySoilAmendment` (e.g. `creditNutrients: false`) or use a distinct non-crediting amendment id for the compost-return path, and keep exactly one nutrient authority. Alternatively drop the direct `applyNutrients` and rely on the amendment credit.
- **Positive regression:** Apply 1,000 kg finished compost → the field nitrogen delta equals one path's expected value, not both.
- **Negative regression:** Two different cured windrows applied to the same field on the same day each produce a distinct priced record and one nutrient credit each.
- **Re-verified:** `manure-storage.ts:991,1056-1088`; `soil-amendments.ts:29-37,508-519`; `crop-nutrients.ts:42-59`; `agronomy.ts:1363-1374` (source-verified).

---

## MNP-05 (Low, confirmed) — `syntheticNmpThresholdEnforcementStatus` has no caller

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/manure-management.ts#syntheticNmpThresholdEnforcementStatus` (line 453).
- **Why:** `manureManagementStatus` reads the `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` constant directly (line 325); the exported wrapper is never called anywhere.
- **Fix:** Delete the wrapper, or have `manureManagementStatus` call it so the helper is the single reader.
- **Positive regression:** A grep for the symbol shows a production caller.
- **Negative regression:** n/a.
- **Re-verified:** grep over `src/farmbench` finds only the definition at `manure-management.ts:453` (source-verified).

---

## MNP-06 (Low, confirmed) — Prompt-named design documents are absent

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` do not exist under `lat.md/`.
- **Why:** Following the prompt's read list literally yields missing paths; archived copies under `latest_plans/archive/` are historical, not current.
- **Fix:** Restore current docs under `lat.md/` or update the prompt reference list and label archive copies historical.
- **Positive regression:** Every named path resolves.
- **Negative regression:** A link checker flags the missing path.
- **Re-verified:** glob of `lat.md/*.md` returns none of the four names (source-verified).

---

## MNP-07 (Low, corrected scope) — `manureManagementStatus` throws on an unknown housing facility id

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/manure-management.ts#manureManagementStatus` (lines 237-244).
- **Why:** A housing with a `facilityId` not present in `catalog.manure_facilities` raises `TypeError`, aborting `get_mmp_status`, `apply_manure` and the Night sweep rather than returning a typed rejection.
- **Fix:** Skip unknown facilities with a recorded warning (or return a structured error the tool maps to a domain code) instead of throwing from a read path.
- **Positive regression:** A housing referencing a missing facility still returns status with a `unknownFacility` warning.
- **Negative regression:** All known facilities still contribute their AU.
- **Correction (source-verified):** there is no Night-sweep caller. `manureManagementStatus` is called only from `tools/registry/compliance.ts:76,738` and `tools/registry/manure.ts:328`; `sweepMmpDeadlines` (`engine/compliance.ts:632`) reads the persisted plan and never calls it. So the abort affects `get_mmp_status`, `file_report` (MMP) and `apply_manure`, not the Night sweep.

---

## MNP-08 (Low, confirmed) — Same-day repeat compost application bypasses the amendment record but still applies nutrients

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` (idempotent same-day branch, lines 253-262) called from `manure-storage.ts#applyFinishedCompost`.
- **Why:** The second compost application to one field on the same clock stamp returns `ok` with `costCents: 0` and no new record, yet `applyFinishedCompost` continues to apply the second windrow's nutrients and delete it, so the amendment effect and its price are skipped while the manure nutrients are not.
- **Fix:** Make the idempotency key include the windrow id (or have `applyFinishedCompost` detect the no-op acknowledgement and refuse/price it explicitly).
- **Positive regression:** Two windrows same field same day → two amendment records or an explicit rejection.
- **Negative regression:** Repeating the same windrow id is still a no-op.
- **Re-verified:** `soil-amendments.ts:253-262`; `manure-storage.ts:991-992,1056-1088,1091-1101` (source-verified).

---

## New findings (enhancement pass)

### NEW-01 (Low) — Finished-compost field application is invisible to manure application records

- **Severity:** Low (compliance-record gap)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/manure-storage.ts#applyFinishedCompost`
  (`src/farmbench/engine/manure-storage.ts:1089-1110`) vs
  `src/farmbench/tools/registry/manure.ts#applyManure` (record append at `:639-728`);
  reader `get_manure_applications` (`src/farmbench/tools/registry/observe.ts:1143`).
- **Why:** `apply_manure` appends a `DrawnApplicationRecord` with nutrients, efficacy and
  field, and that record is what the MMP filing covers
  (`coveredYears`/`manureApplicationRecordIds`, `tools/registry/compliance.ts:156-187`)
  and what `get_manure_applications` reports. `applyFinishedCompost` applies field
  nutrients and records only violations; it never appends an application record, so
  compost land application is absent from the compliance history and from MMP coverage.
- **Fix:** Append a compost application record (a record kind without a herd id, or the
  same record with an explicit `source: 'compost'` and the windrow id) so one history
  covers every manure land application.
- **Positive regression:** Applying a cured windrow adds one record visible through
  `get_manure_applications` and covered by the next MMP filing.
- **Negative regression:** Raw-manure record ids and counts are unchanged.

---

## Enhancement pass summary

- MNP-01: confirmed (source-verified, `compliance.ts:653-655,714-716`;
  `manure-storage.ts:1252`).
- MNP-02: confirmed (source-verified, `manure-storage.ts:1044`).
- MNP-03: corrected (waterClass is passed; mitigation inputs are omitted and the
  omission is conservative; the real under-check is the missing unknown-distance
  penalty).
- MNP-04: confirmed (source-verified, `soil-amendments.ts:29-37,508-519`;
  `agronomy.ts:1363`).
- MNP-05: confirmed (source-verified, `manure-management.ts:325,453`).
- MNP-06: confirmed (source-verified, missing `lat.md` files).
- MNP-07: corrected scope (no Night-sweep caller).
- MNP-08: confirmed (source-verified, `soil-amendments.ts:253-262`).
- NEW-01: new Low (source-verified).
- Counts: confirmed 6, corrected 2, invalidated 0, new 1.
