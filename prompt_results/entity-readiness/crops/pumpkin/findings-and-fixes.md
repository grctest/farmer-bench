# Findings and fixes: Pumpkins (`pumpkin`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every current finding is **source-verified** against the checked-out source; no finding depends on a runtime probe that was not run. Items previously reported but now fixed are listed at the end and are not counted as current findings.

## F-PUMP-01 - Soil-temperature gate is 12 C, not the prompt/design 10 C

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: timing-curves.ts#PLANTING_SLOPES.pumpkin.minSoilTempC=12 while crops/pumpkin.json#gdd.base_c=10 and the prompt states a 10 C gate; pumpkin has no calibrated group.

**Fix**: Set PLANTING_SLOPES.pumpkin.minSoilTempC to the published 10 C base.

**Regression scenarios**:

- Positive: a 10.5 C seedbed passes
- Negative: a 7 C seedbed is refused

## F-PUMP-02 - CONTRACT_GATED_CROPS is a price fallback, not a hard sale prerequisite

**Severity**: High. **Evidence class**: source-verified.

**Evidence**: timing-curves.ts#CONTRACT_GATED_CROPS aliases CONTRACT_DISCOUNTED_CROPS; contractSettlementMode returns 'spot_fallback' and the source comment explicitly says 'no hard no-sale gate'. Pumpkin is a member; the prompt asserts a signed buyer is a real prerequisite.

**Fix**: If a hard prerequisite is intended, add a fail-closed sale gate keyed on signed-buyer state in market-sale-paths.ts#settledLotPriceCents; otherwise correct the prompt to priced-fallback semantics.

**Regression scenarios**:

- Positive: a contracted pumpkin lot earns the full band
- Negative: an uncontracted lot takes the 0.8x fallback and cannot earn the premium

## F-PUMP-03 - Pollination effect is catalog 'strong', not fs25_boosted as the prompt states

**Severity**: Low. **Evidence class**: source-verified (historical premise).

**Evidence**: crops/pumpkin.json#pollination_effect='strong'; bees.ts#POLLINATION_EFFECT_SENSITIVITY.strong=1 and CROP_POLLINATION.pumpkin=[1,1]. The strongest response is implemented under a different flag name.

**Fix**: Update the prompt/design to cite 'strong'; no code fix needed.

**Regression scenarios**:

- Positive: a 1 hive/ac placement maximises fruit set
- Negative: removing hives cuts realised yield

## F-PUMP-04 - No runtime proof of hand-harvest labour binding or 7-14 day chilling curve

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: Produce grades immature/chilled/rotted exist in grade-discounts.ts and storage handling in grain-handling.json; no fixed-seed dispatcher probe confirmed crew binding, 10 C chilling injury or holding-life regrade.

**Fix**: Run an authorised fixed-seed playthrough asserting crew-bound hand harvest and a sub-10 C chilling downgrade within 7-14 days.

**Regression scenarios**:

- Positive: a chilled lot grades 'chilled' and earns less
- Negative: a held-past-14-day lot grades 'rotted'

## Now-fixed items (removed from the current finding count)

- The fruit/produce profile is modelled explicitly (80-85% ideal holding moisture, 10-13 C / 70-75% RH, no test weight) rather than falling through a grain profile.
- The strongest pollination response is implemented (under catalog flag 'strong') with a live caller in crop-completion.ts#harvestCompletion.
- `fresh_pumpkin` specialty programme and produce grades immature/chilled/rotted are live.
