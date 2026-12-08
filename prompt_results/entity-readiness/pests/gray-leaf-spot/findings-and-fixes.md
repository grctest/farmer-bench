# Findings and fixes: gray_leaf_spot

Ranking: Critical / High / Medium / Low. Counts (original): Critical 0, High 0, Medium 1, Low 4.
Counts after the enhancement pass: Critical 0, High 0, Medium 2, Low 4
(NEW-01 added; see [Enhancement pass summary](#enhancement-pass-summary)).

## GLS-M1 (Medium) — No beneficial organism targets gray_leaf_spot

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/beneficials.ts:26-55` (BENEFICIAL_PROFILES),
  `:335-358` (`cropRelevantBeneficialSuppression`).
- **Why it matters:** the observation/opportunity path advertises "a spray work
  order or a beneficial release" as the next enabling tool, but for this disease
  no beneficial profile names it, so a release yields no suppression
  (`activePestIds=[gray_leaf_spot]` narrows to empty → returns 1). An agent that
  follows the advertised alternative gets no effect - material friction and a
  misleading capability claim.
- **Exact fix:** either add a beneficial profile with
  `targetPestIds: ['gray_leaf_spot']` (and register its input product), or make
  the alert/opportunity text name only `spray_field` when
  `cropRelevantPestIds(cropId)` does not include the active profile id.
- **Positive regression:** release of a fungus-gnat-style predator on a corn
  field with gray leaf spot reduces its pressure factor below 1; assert
  `cropRelevantBeneficialSuppression(field, 'corn', clock, ['gray_leaf_spot']) < 1`.
- **Negative regression:** with no release, assert the factor is exactly 1 and
  the alert text does not promise a beneficial alternative.
- **Re-verified:** `beneficials.ts:24-57` (no profile names `gray_leaf_spot`),
  `:335-357` (source-verified).
- **Fix assessment:** valid; prefer the alert-text branch unless a calibrated
  beneficial is registered - every profile id also needs provisional and
  source register rows (`beneficials.ts:18-23`).

## GLS-L1 (Low) — Degree-day pressure band is advisory-only
- **Evidence:** source-verified. `pests.ts:905-923`, `:1062-1108`. Documented V-03.
- **Fix:** none required beyond advisory labelling.
- **Positive regression:** forecast alert still fires.
- **Negative regression:** removing the band leaves lot values unchanged.
- **Re-verified:** `pests.ts:905-923` (only `field-work-advisory.ts:232` and
  `observe-alerts.ts:1930` call it), `pests.ts:1062` (`pestDailyGrowth` has no
  caller) (source-verified).
- **Fix assessment:** valid as written.

## GLS-L2 (Low) — Threshold alert collapses guilds to one scalar
- **Evidence:** source-verified. `pests.ts:667-677`.
- **Why:** on corn, registry order picks `corn_rootworm` before `gray_leaf_spot`.
- **Fix:** persist guild components and feed them to `profileForCropState`.
- **Positive regression:** a disease-dominant read alerts `gray_leaf_spot`.
- **Negative regression:** an insect-dominant read still alerts `corn_rootworm`.
- **Re-verified:** `pests.ts:665-677` (one accumulated scalar passed as weeds,
  insects and disease; strict `>` keeps the earlier `corn_rootworm` on ties)
  (source-verified).
- **Fix assessment:** valid as written.

## GLS-L3 (Low) — `projectResistanceTrajectory` has no production caller
- **Evidence:** source-verified. `pests.ts:1192-1227`.
- **Fix:** document as advisory or wire into an advisory tool.
- **Positive regression:** advisory trajectory prints.
- **Negative regression:** removing it leaves `fieldMoaResistance` unchanged.
- **Re-verified:** `pests.ts:1192` is the only match in `src/farmbench`
  (source-verified).
- **Fix assessment:** valid as written.

## GLS-L4 (Low) — Treatment cost is advisory, not charged per acre
- **Evidence:** source-verified. `pests.ts:304-312`, `:963-1019`.
- **Why:** 3,000¢/acre drives the threshold math; the ledger charges product,
  machine and labour.
- **Fix:** post an application-fee line or document the inventory cost authority.
- **Positive regression:** completed spray debits the product lot.
- **Negative regression:** below-threshold spray is refused and no charge posts.
- **Re-verified:** `pests.ts:304-312`, `:963-1019`; the only per-acre treatment
  charge is `weedCompletionCharges` for `operation === 'weed'`
  (`agronomy.ts:770-812`) (source-verified).
- **Fix assessment:** valid; same root cause as `dry-bean-sclerotinia/S-02`
  and the stage-5 findings of the fusarium and potato-late-blight reports. Fix
  once in a shared spray-charge authority.

---

## New findings (enhancement pass)

## NEW-01 (Medium) — Harvest disease loss can be priced with the wrong profile

- **Evidence:** source-verified. `agronomy.ts:1603-1618` stamps one
  `settledPestProfileId` chosen by the highest guild pressure;
  `crop-completion-harvest.ts:1013-1027` and `:1235-1253` feed that id back to
  `profileForCropState`, where `pests.ts:539-543` returns it before the stage
  gate.
- **Where:** `src/farmbench/engine/agronomy.ts:1603-1618`, `:2059-2073`;
  `src/farmbench/engine/crop-completion-harvest.ts:1013-1027`, `:1235-1253`;
  `src/farmbench/engine/pests.ts:535-560`; `src/farmbench/engine/yield.ts:452-464`.
- **Why it matters:** the single persisted slot can hold an insect or weed
  profile (for example `corn_rootworm`) when that guild out-pressures disease on
  the last Night tick. At harvest the corn branch then finds no disease profile
  and prices gray leaf spot with `diseaseSeverityYieldFactor`'s default 0.25
  band instead of the profile's 0.18, and `pestSettlementEconomics` books the
  wrong profile's cost, efficacy and max loss. Even with no stamp, the mature
  stage excludes `gray_leaf_spot`, so the 0.18 band is not reached.
- **Exact fix:** persist the settled disease profile separately (for example
  `settledDiseaseProfileId`) or have the harvest branch select the disease
  profile for the host crop without the stage gate; never price a disease loss
  from a non-disease profile id.
- **Positive regression:** after a season where rootworm out-pressures disease,
  a corn harvest with infection pressure settles the gray-leaf-spot 0.18 band
  and reports `profileId: 'gray_leaf_spot'`.
- **Negative regression:** a clean corn harvest still reports no pest
  economics.

---

## Enhancement pass summary

| Finding | Disposition | Basis |
|---|---|---|
| GLS-M1 | Confirmed (Medium) | `beneficials.ts:24-57`, `:335-357` |
| GLS-L1 | Confirmed (Low) | `pests.ts:905-923`, `:1062` |
| GLS-L2 | Confirmed (Low) | `pests.ts:665-677` |
| GLS-L3 | Confirmed (Low) | `pests.ts:1192` |
| GLS-L4 | Confirmed (Low) | `agronomy.ts:770-812`, `pests.ts:304-312` |
| NEW-01 | New (Medium) | persisted profile slot misprices harvest disease loss |

Counts: confirmed 5, corrected 0, invalidated 0, new 1 (superseded 0,
needs-runtime 0). Runtime was not re-probed.
