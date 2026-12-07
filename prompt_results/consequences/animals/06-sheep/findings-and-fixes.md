# Findings and fixes — sheep

Counts: Critical 0 · High 0 · Medium 1 · Low 2.

## Resolved since prior audit

No prior audit artifacts exist in this output directory (it was empty at start).

---

## S-01 — Wool clip is graded once at shear and carries no storage/provenance metadata

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/animal-enterprises.ts#shearWool`
  (:268); lot construction at :304-313 (`id`, `productId`, `quantity`, `unit`,
  `valueCents`, `grade` only).
- **Why it matters:** the egg path stamps `origin` and `storageQuality` and can step a
  lot's grade down on warm/stale storage (`species-husbandry.ts:1018-1063`), but the
  wool lot carries neither. A clip stored wet or contaminated after shearing keeps its
  shearing-day grade and value forever, so post-shear degradation and buyer refusal on
  storage grounds cannot occur.
- **Exact fix:** stamp `origin: { herdId, yearIndex, day }` and `storageQuality: { storedYearIndex, storedDay }`
  on the wool lot, and add a Night wool-storage pass that steps the grade down (never up)
  from persisted moisture/condition, mirroring the egg cold-chain loop.
- **Positive regression:** shear a `B` clip, store it damp for the documented window →
  grade steps to `C` and `valueCents` is repriced at sale.
- **Negative regression:** a dry, promptly sold clip keeps `B` and its original value.

## S-02 — Wool price is a provisional constant

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/animal-enterprises.ts#WOOL_CENTS_PER_LB`
  (:31), commented "Published wool yield and price (provisional)" (:29).
- **Why it matters:** the wool outlet's entire economic value rests on an uncalibrated
  constant, so wool profitability is unverified rather than measured.
- **Exact fix:** bind wool price to the catalog provisional-register (as fish price does
  via `fishProvisionalPrice`) and publish `constantId`/limitation on the readout.
- **Positive regression:** catalog override changes the settled wool value.
- **Negative regression:** absent an override the fallback 113c is used and disclosed as provisional.

## S-03 — Moisture taint is hard-coded off in wool grading

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd`
  (:43-49): `fleeceConditionGrade(herd, ordinal, false)`.
- **Why it matters:** wet fleece damage is never priced directly at the wool outlet; the
  code comment argues health already absorbed it, but that is an indirect and unverified
  channel. A wet clip can therefore grade higher than its condition warrants.
- **Exact fix:** derive the moisture flag from persisted fleece/weather state instead of a
  literal `false`, and let `fleeceConditionGrade` cap the grade when it is set.
- **Positive regression:** a flock with wet-fleece state grades at most `B`.
- **Negative regression:** a dry flock grades by health alone, unchanged.

## Resolved / still-open
None to report (no prior audit present).
