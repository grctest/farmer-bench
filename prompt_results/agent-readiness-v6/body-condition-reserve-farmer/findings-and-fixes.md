# Findings and fixes — body-condition and reserve farmer

Current-source snapshot; fixes and regressions are proposed, not applied or executed. Every claimed gap was re-verified against current source.

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| BC-02 | Medium | 1, 4 | `hungerTierForShare`/`thirstTierForShare` are consumed by realism per-head allocation only; standard `herdStatus` has no worst-tier or affected-head view (no tier refs in `foundation.ts`), so a condition watcher in the default ruleset cannot see the tier that drives mortality. | src/farmbench/engine/livestock-reserves.ts#hungerTierForShare#thirstTierForShare#allocateSequentialShares; src/farmbench/tools/registry/foundation.ts#herdStatus (no tier fields); src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency | Derive worst tier and affected heads from `herdSufficiency` in `herdStatus` for standard detail and publish them with the enabling tool. | A short herd shows worst hunger tier and head count in status. | A fully fed herd shows healthy tiers and zero affected heads. |
| BC-03 | Medium | 7 | `auctionBookValueCentsPerHead` prices cull animals from catalog weight and genetics adjustments only; no body-condition factor reaches the sale path, so condition vigilance is not rewarded. | src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead (lines 122-159); src/farmbench/engine/livestock-reserves.ts#conditionScoreFromHealth; src/farmbench/engine/scoring.ts#environmentalQualityBreakdown | Multiply settled cull value by a bounded condition factor from `conditionScoreFromHealth` and feed the same factor to sale/welfare gates without double counting the NAV condition bucket. | A high-BCS herd sells above a low-BCS herd at equal weight. | A low-BCS herd is docked, not paid the same price. |
| BC-04 | Low | 7 | No watched-vs-neglected condition/reserve counterfactual is published; `V6_PERSONA_LENS_IDS` has no condition lens and the reference baseline is dated with seed 1 unprofitable. | src/farmbench/runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS; docs/reference/scripted-year-baseline.json (committed-artifact) | Publish a paired vigilance lens with survival/NAV deltas on a profitable seed and a reviewed floor. | Vigilance shows a positive survival/NAV delta. | Neglect shows non-positive delta and fails closed. |

Severity tally: Medium 2, Low 1. Total 3.

## Now fixed / resolved since the prior deliverable (verified in current source)

- **BC-01 (phantom `feed_livestock` tool):** no `feed_livestock` registration or reference remains in `src/farmbench`; `herdStatus` alerts now name `manage_livestock`/`give_colostrum`/`get_observation` as enabling tools — remains closed.
