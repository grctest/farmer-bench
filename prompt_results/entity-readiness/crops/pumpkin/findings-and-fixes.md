# Findings and fixes: Pumpkins (`pumpkin`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every finding is source-verified; no finding depends on a runtime probe that was not run.

## F-PUMP-01 - Soil-temperature gate is 12 C, not the prompt/design 10 C

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.pumpkin.minSoilTempC = 12 (comment: "matching sorghum") while the prompt and doc-level claim is 10 C; pumpkin has no calibrated group.

**Fix**: Set the pumpkin gate to the published 10 C or update the published spec to 12 C, and add a boundary test.

**Regression scenarios**: Positive: an 11 C seedbed is accepted. Negative: an 8 C seedbed is refused.

## F-PUMP-02 - CONTRACT_GATED_CROPS is a price fallback, not a hard sale prerequisite

**Severity**: High. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/timing-curves.ts#CONTRACT_GATED_CROPS aliases CONTRACT_DISCOUNTED_CROPS and contractSettlementMode returns spot_fallback; the source comment states there is explicitly "no hard no-sale gate". Pumpkin is a member. The prompt asserts a signed buyer is a real prerequisite.

**Fix**: Rename the outward-facing label to "contract-discounted", keep the 0.8 fallback, and correct the design text; only add a hard gate if that is the intended benchmark rule.

**Regression scenarios**: Positive: uncontracted pumpkin settles at 0.8x reference. Negative: a forged contract flag cannot restore full price.

## F-PUMP-03 - Pollination effect is catalog "strong", not fs25_boosted as the prompt states

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: catalog/data/crops/pumpkin.json pollination_effect = "strong"; src/farmbench/engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY.strong = 1 and CROP_POLLINATION.pumpkin = [1 hive/ac, 1] - the strongest response is implemented, but under a different flag name than the prompt claims.

**Fix**: Update the prompt/design text to "strong" or add an explicit alias; keep the live hive sensitivity.

**Regression scenarios**: Positive: hive density moves fruit set with sensitivity 1. Negative: a non-pollinating crop gets no boost.

## F-PUMP-04 - No runtime proof of hand-harvest labour binding or 7-14 day chilling curve

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: Produce grades immature/chilled/rotted exist in src/farmbench/engine/grade-discounts.ts and storage handling in catalog/data/grain-handling.json; no fixed-seed dispatcher probe confirmed crew binding, 10 C chilling injury or holding-life regrade.

**Fix**: Run an authorised probe with a crew-bound hand-pick order, then hold the lot above and below 10 C and assert grade/cash diverge.

**Regression scenarios**: Positive: a well-held lot stays top grade. Negative: sub-10 C holding yields "chilled" and less cash.
