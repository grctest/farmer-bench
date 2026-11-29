# Findings and fixes — body-condition and reserve farmer

Current-source re-audit dated 2026-11-29. Fixes and regressions are proposed, not applied or executed. All gaps were re-verified against current source.

## Still open

| ID | Severity | Stage | Grounded finding (source-verified) | Current source / symbol | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| BC-02 | Medium | 1, 4 | `hungerTierForShare`/`thirstTierForShare` (`livestock-reserves.ts:433-443`) are consumed by realism per-head allocation (`:553-554`) only; standard `herdStatus` (`foundation.ts:198`) uses `reserveQualityReport` and has no worst-tier or affected-head view (no tier refs in `foundation.ts`), so a condition watcher in the default ruleset cannot see the tier that drives mortality. | `livestock-reserves.ts#hungerTierForShare#thirstTierForShare#allocateSequentialShares`; `tools/registry/foundation.ts#herdStatus`; `livestock-tick-helpers.ts#herdSufficiency` | Derive worst tier and affected heads from `herdSufficiency` in `herdStatus` for standard detail and publish them with the enabling tool. | A short herd shows worst hunger tier and head count in status. | A fully fed herd shows healthy tiers and zero affected heads. |
| BC-03 | Medium | 7 | `auctionBookValueCentsPerHead` (`registry-livestock-depth.ts:122-159`) prices cull animals from catalog weight (0.74 dressing share) and genetics adjustments only; no body-condition factor reaches the sale path, so condition vigilance is not rewarded. | `tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead`; `livestock-reserves.ts#conditionScoreFromHealth`; `scoring.ts#environmentalQualityBreakdown` | Multiply settled cull value by a bounded condition factor from `conditionScoreFromHealth` and feed the same factor to sale/welfare gates without double counting the NAV condition bucket. | A high-BCS herd sells above a low-BCS herd at equal weight. | A low-BCS herd is docked, not paid the same price. |
| BC-04 | Low | 7 | No watched-vs-neglected condition/reserve counterfactual is published; `V6_PERSONA_LENS_IDS` has no condition lens and the reference baseline is dated with seed 1 unprofitable. | `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Publish a paired vigilance lens with survival/NAV deltas on a profitable seed and a reviewed floor. | Vigilance shows a positive survival/NAV delta. | Neglect shows non-positive delta and fails closed. |

Severity tally: Medium 2, Low 1. Total 3.

## Now fixed / resolved (verified in current source)

- **BC-01:** no `feed_livestock` registration or reference remains in `src/farmbench`; `herdStatus` alerts name `manage_livestock`/`give_colostrum`/`get_observation` as enabling tools.
