# Findings and fixes — Barley (spring type) (`barley`)

Severity rubric: **Critical** (core-loop blocker/state corruption/money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

Every current finding is **source-verified** against the checked-out source; no finding depends on a runtime probe that was not run. Prior text in this folder is a `committed-artifact` (2026-11-28) used only to preserve IDs.

## F-BAR-01 — Prompt cites crop-quality.ts for barley protein; live owner is crop-nutrients.ts

**Severity:** Low. **Evidence class:** source-verified.

**Evidence:** Prompt cites `barleyProteinPctFromNitrogen` in `crop-quality.ts`; the live owner is `src/farmbench/engine/crop-nutrients.ts:127` (callers at crop-completion-harvest.ts:683, crop-operations.ts:347, observability.ts:643). `crop-quality.ts` owns the 9–12.5% acceptance band (`MALTING_PROTEIN_BAND_PCT:1535`, `maltingBarleyQuality:1561`).

**Exact fix:** Update the citation; no code fix.

**Regression scenarios:**

- Positive: A metered 80 lb/ac N plan lands protein in 9–12.5% and grades malting.
- Negative: A heavy early N dose pushes protein above 12.5% and the lot grades feed.

## F-BAR-02 — Calibrated spring-grain soil gate is 3 C, not the published 4 C

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** `CALIBRATED_PLANTING_WINDOWS.spring_grain.minSoilTempC = 3` (timing-curves.ts:341-346) while `PLANTING_SLOPES.barley.minSoilTempC = 4` (timing-curves.ts:~80), catalog `gdd.base_c = 4` (barley.json:4-9), and `calibratedPlantingCropForCrop('barley') -> 'spring_grain'` (:395). The calibrated 3 °C gate can admit a seedbed the published 4 °C contract refuses.

**Exact fix:** Set `spring_grain.minSoilTempC` to 4 or add a distinct small-grain calibrated group keyed to barley.

**Regression scenarios:**

- Positive: A 4.5 °C seedbed passes and GDD accrues.
- Negative: A 3.5 °C seedbed is refused at planting and does not bank thermal time.

## F-BAR-03 — Malting protein-band plan discrepancy cannot be reconciled from plans

**Severity:** Low. **Evidence class:** source-verified.

**Evidence:** The prompt records a plan text stating an 11.5–13.5% malting spec; source contract is 9–12.5% (`MALTING_PROTEIN_BAND_PCT`). `plans/` is excluded by the prompt's own evidence rule, so the discrepancy cannot be reconciled inside this audit.

**Exact fix:** Reconcile the plan text to the 9–12.5% source band outside this audit; no source change.

**Regression scenarios:**

- Positive: 12.5% protein grades malting.
- Negative: 13.0% protein grades feed.

## F-BAR-04 — Straw byproduct posts other_income at harvest

**Severity:** High. **Evidence class:** source-verified.

**Evidence:** At barley harvest the `straw_yielding` flag creates a `straw-bedding` lot and posts `inventory` debit / `other_income` credit immediately (crop-completion-harvest.ts:283-311, recovered straw from :1260). The byproduct is counted as revenue before any straw sale; a later sale can count it again.

**Exact fix:** Defer the `other_income` posting to a straw sale; keep an inventory-only entry at creation and add a double-count guard at `settledLotPriceCents`.

**Regression scenarios:**

- Positive: Harvest a straw-yielding barley field and assert zero `other_income` until a straw sale settles.
- Negative: A replayed harvest or bale produces no second income credit.
## Now-fixed items (removed from the current finding count)

- Nitrogen-driven protein is wired: `crop-nutrients.ts#barleyProteinPctFromNitrogen` feeds `crop-quality.ts#maltingBarleyQuality` at `crop-completion-harvest.ts:683-700`, and field status projects protein (`observability.ts:639`).
- Grain profile, `malting_barley` programme, stubble/straw/mulch flags and DON rejection are live (source-verified).
- Storage/drying/mycotoxin chain persists lot quality and price (`crop-quality.ts#advanceStoredCropQuality`, `drying.ts#mycotoxinRiskIndex`, `storage-logistics.ts#advanceWetHoldingClocks`).
