# Findings and fixes - beekeeper coordination and bloom spray

Ranked Critical / High / Medium / Low. All findings are **source-verified**;
no runtime probe was performed.

Summary: 0 Critical, 0 High, 3 Medium, 2 Low.

---

## F36-01 (Medium) - Pollinator spray gate uses "any apiary exists" instead of real foraging adjacency

- Evidence class: source-verified.
- Location: `src/farmbench/tools/work-order-label-checks.ts` (174-175 and
  485-486); `src/farmbench/engine/application-constraints.ts#pollinatorAllowed`
  (447-457).
- Why: `bloomActive` is `stage === 'flowering'` and `coloniesForaging` is
  `state.apiary.length > 0 && stage === 'flowering'`. A dead or distant colony
  blocks a bloom spray, a neighbour's adjacent hives are ignored when the agent
  has no apiary, and no seam/field link or bloom-calendar state is consulted.
  The refusal is real, but it is not evidence about the field.
- Exact fix: compute `coloniesForaging` from live, field-linked colonies
  (`effectiveHives` over seams for this field, plus neighbour apiaries inside
  drift distance) and `bloomActive` from the stand stage or shared bloom helper.
- Positive regression: a flowering field with only distant hives is not
  refused; with a seamed live colony it is.
- Negative regression: a non-flowering field is unchanged.

## F36-02 (Medium) - `beeHazardYieldFactor` is a flat 0.88 crop penalty, not a bee-protection measure

- Evidence class: source-verified.
- Location: `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`
  (2040-2047); caller `src/farmbench/engine/crop-completion-harvest.ts`
  (1084-1099).
- Why: the factor returns 0.88 whenever a bloom insecticide spray completed and
  a boolean `coloniesForaging` is true; it does not vary with hive count,
  colony health, distance or coordination, and it discounts the **crop's**
  yield rather than protecting or crediting the bees. The live colony input is
  passed, but only as a boolean.
- Exact fix: accept effective hive coverage and a coordination flag and scale
  the factor (e.g. `1 - loss * min(1, coverage) * (coordinated ? 0.5 : 1)`),
  and surface the applied factor in the harvest response.
- Positive regression: more healthy hives or coordination yields a smaller
  crop discount.
- Negative regression: no bloom spray keeps factor 1.

## F36-03 (Medium) - Coordination changes consequences but not spray timing or legality

- Evidence class: source-verified.
- Location: `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators`
  (775-810) and `#pollinatorNoticeActive` (867-884);
  `src/farmbench/tools/work-order-label-checks.ts` (174-175);
  `src/farmbench/engine/bees.ts` (1226-1255, 1707-1749).
- Why: the notice suppresses drift health loss and the contract fee dock, but
  `checkApplicationLabel` never reads it, so notifying does not unlock or
  reschedule a spray. The notice is also field-wide, free, capped at 12 and
  valid 30 days, and accepts an `apiaryId` that is never validated.
- Exact fix: make the notice a sprayed-field-scoped prerequisite or warning in
  the spray booking, validate the apiary, and keep the consequence suppression.
- Positive regression: a spray toward hives warns when no notice exists, and
  the notice is required to suppress fallout.

## F36-04 (Low) - Contract bloom-spray evidence needs flowering on the settlement day

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts` (1714-1727);
  `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` (144-175).
- Why: `contractBloomSpray` finds an applied spray inside the rental window,
  but `bloomSpray` is then set only if the target field is flowering at the
  settlement instant (`floweringFieldIds.has(targetFieldId)`). A spray during
  bloom followed by the bloom ending before `endDay` escapes the fee dock.
- Exact fix: use the flower stage on the spray's applied tick (or the
  stand stage recorded on the work order) instead of the settlement-day stage.

## F36-05 (Low) - Drift geometry uses hive placement standoff, not actual field distance

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts#beeDriftExposureFactor` (204-263);
  `BEE_DRIFT_STANDOFF_M` (197-201).
- Why: the target point is the spray field centroid plus a standoff chosen by
  placement label (`yard` 1,200 m), not the distance from the hive seam field
  to the sprayed field. An adjacent hive in the yard is treated as far downwind;
  a distant `spray_adjacent` hive is treated as close.
- Exact fix: use the hive seam field's `fieldLocationFromId` as the target and
  the sprayed field as the source.
