# Findings and fixes: gray_leaf_spot

Ranking: Critical / High / Medium / Low. Counts: Critical 0, High 0, Medium 1, Low 4.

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

## GLS-L1 (Low) — Degree-day pressure band is advisory-only
- **Evidence:** source-verified. `pests.ts:905-923`, `:1062-1108`. Documented V-03.
- **Fix:** none required beyond advisory labelling.
- **Positive regression:** forecast alert still fires.
- **Negative regression:** removing the band leaves lot values unchanged.

## GLS-L2 (Low) — Threshold alert collapses guilds to one scalar
- **Evidence:** source-verified. `pests.ts:667-677`.
- **Why:** on corn, registry order picks `corn_rootworm` before `gray_leaf_spot`.
- **Fix:** persist guild components and feed them to `profileForCropState`.
- **Positive regression:** a disease-dominant read alerts `gray_leaf_spot`.
- **Negative regression:** an insect-dominant read still alerts `corn_rootworm`.

## GLS-L3 (Low) — `projectResistanceTrajectory` has no production caller
- **Evidence:** source-verified. `pests.ts:1192-1227`.
- **Fix:** document as advisory or wire into an advisory tool.
- **Positive regression:** advisory trajectory prints.
- **Negative regression:** removing it leaves `fieldMoaResistance` unchanged.

## GLS-L4 (Low) — Treatment cost is advisory, not charged per acre
- **Evidence:** source-verified. `pests.ts:304-312`, `:963-1019`.
- **Why:** 3,000¢/acre drives the threshold math; the ledger charges product,
  machine and labour.
- **Fix:** post an application-fee line or document the inventory cost authority.
- **Positive regression:** completed spray debits the product lot.
- **Negative regression:** below-threshold spray is refused and no charge posts.
