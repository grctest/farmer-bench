# Stage 3 - Strain and mitigation

Does repetitive work beyond six hours add strain hazard, PPE clamp the rate, and certified
operators halve it?

## Public surface

- `src/farmbench/engine/safety-system.ts#ERGONOMIC_HOURS_THRESHOLD`,
  `#ergonomicInjuryRate`, `#safetyIncidentRate`, `#heatInjuryFactor`.
- PPE: `src/farmbench/engine/labour-compliance.ts#ppeStatus`, `#ppeHazardFactor`,
  `#PPE_PROFILES`, `buy_ppe` (`registry/compliance.ts`).
- Certification: `src/farmbench/engine/safety.ts#certifiedRateMultiplier`,
  `#isSafetyCertified`; exams via `workforce.ts#attemptCertification`.

## What the design docs promise

`lat.md/environmental-systems.md#Worker safety`: `ergonomicInjuryRate` starts only beyond
`ERGONOMIC_HOURS_THRESHOLD` (6 hours), capped at 0.002; PPE is clamped into 0.2-1; a certified
operator halves the hazard through `certifiedRateMultiplier` (0.5).

## Source trace

- `ergonomicInjuryRate = min(0.002, extraHours × 0.00008 × (1 + fatigue/100) × mitigation)`,
  `mitigation = clamp(ppe, 0.2, 1) × (certified ? 0.75 : 1)`.
- `safetyIncidentRate` uses `applyCertifiedDiscount` = ×0.5 when `certified`.
- `rollInjury` passes `certified = isSafetyCertified(worker.certifications)`, the first
  boolean ("any of the four published certs"), to both formulas.
- `ppeHazardFactor` picks the single line with the lowest hazard factor, scales by its coverage
  (`min(1, allocated / employed heads)`) and returns `1 - coverage × (1 - best)`.

## What works

- The six-hour threshold is real: strain risk is zero at or below six hours and grows with
  extra hours and fatigue, capped at 0.002.
- PPE genuinely clamps the rate (floor 0.2) and is state-derived from purchased stock and
  headcount coverage - no caller-declared PPE can substitute.
- Certification genuinely halves the general injury rate and reduces strain.

## What is broken or missing for an AI agent

1. **Any certification counts as fully certified (Medium).** `isSafetyCertified` is true when
   *any* of `sprayer_applicator`, `cdl`, `equipment_training`, `wps_handler` is held, and
   `rollInjury` passes that one boolean for all tasks. A worker holding only a CDL gets the
   50% hazard discount, the strain discount and the severity mitigation for field, shop and
   spray work alike.
2. **The strain certification discount is 0.75, not 0.5 (Medium).** `ergonomicInjuryRate`
   uses `certified ? 0.75 : 1` while the published `certifiedRateMultiplier` is 0.5; the two
   hazard paths disagree for the same credential.
3. **One PPE line protects against every hazard (Medium).** `ppeHazardFactor` returns the best
   single line's factor for the whole crew; a respirator (0.5) discounts lacerations and
   strain as much as inhalation, and a `fall_harness` (factor 1) never helps the injury rate
   even though it satisfies confined-space entry. PPE never wears out or is consumed.
4. **PPE coverage is headcount-only (Low).** Coverage is allocated units over employed heads;
   off-shift or non-working hands dilute the protection of the crew actually working.

## How to fix

- Match the certification to the task: pass the relevant cert (or a per-hazard set) into the
  injury roll instead of an "any cert" boolean; keep `equipment_training` for machinery,
  `wps_handler` for pesticide handling and so on.
- Use one certified discount authority (`applyCertifiedDiscount`) in `ergonomicInjuryRate`.
- Make PPE hazard-specific (respiratory, cut, fall, hearing) and sum the applicable lines per
  hazard; consume or wear PPE.
- Base coverage on workers actually scheduled that day.
