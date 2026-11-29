# Findings and fixes — Potatoes (`potato`)

Severity rubric: **Critical**, **High**, **Medium**, **Low** as defined by the prompt. All current findings are **source-verified** against the current tree; the prior folder text is a `committed-artifact` used only to preserve IDs.

## F-POT-01 — CONTRACT_GATED_CROPS is a price fallback, not a hard prerequisite

**Severity:** High. **Evidence class:** source-verified.

**Evidence:** `CONTRACT_GATED_CROPS` is a backward alias of `CONTRACT_DISCOUNTED_CROPS` (timing-curves.ts:991,1016) and `contractSettlementMode` explicitly returns `spot_fallback` with the comment 'no hard no-sale gate' (:1027-1036). Potato is a member. The catalog also lists potato in `spot_elevator`, `direct_local`, `direct_csa` and `food_hub` (markets.json:3-88), so it is not contract/specialty-only as the prompt assumes.

**Exact fix:** If a hard prerequisite is intended, add a fail-closed sale gate keyed to signed-buyer state; otherwise correct the prompt and `lat.md/plan-prompts.md` to priced-fallback semantics.

**Regression scenarios:**

- Positive: A contracted US No. 1 lot earns the full contract band.
- Negative: An uncontracted lot takes the 0.8× fallback and never earns the contract premium.

## F-POT-02 — Cure temperature bands disagree across catalog, prompt and code

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** Cure bands disagree: catalog handling notes say 10–15 °C at 95% RH for 10–14 days (grain-handling.json, potato handling_notes), the prompt says 13–16 °C, and `potatoCureOutcome` derives 5/8/14/21 curing days from soil-temperature bands >25/>20/≥7 °C (crop-quality.ts:135-142).

**Exact fix:** Publish one cure band and drive `potatoCureOutcome.curingDays` from it.

**Regression scenarios:**

- Positive: A 12-day cure at 14 °C reaches US No. 1 with 0.45–0.95 storability.
- Negative: A lot cured outside the published band is graded down.

## F-POT-03 — fs25_boosted pollination is a hidden multiplier for a tuber crop

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** `potato.json#pollination_effect = 'fs25_boosted'` and `bees.ts:518` maps potato to the boost; `canonicalPollinationFactor` is live at harvest (crop-completion-harvest.ts:1004,1047). But no potato hive-placement decision is surfaced — the boost is a hidden multiplier for a tuber crop, not an agent-facing capacity choice.

**Exact fix:** Gate the boost out for root/tuber crops or surface a genuine hive decision; otherwise mark the flag deprecated for potato.

**Regression scenarios:**

- Positive: An arranged hive near a potato field is visible and changes a decision the agent can make.
- Negative: Removing the hive seam leaves tuber yield and grade unchanged and the flag is documented as vestigial.

## F-POT-04 — Scoped-machine and mandatory-plow gates not runtime-probed

**Severity:** Low. **Evidence class:** source-verified.

**Evidence:** Crop-scoped `potato_planter_4row`/`potato_harvester_2row` and the next-season plow are live (`scheduler/machine-capability.ts#headerCoversCrop`, `equipment.json:829,856`; `PLOW_REQUIRED_AFTER_CROPS` in crop-completion.ts:199-202), but no dispatcher probe of a generic-planer refusal or plow requirement was run.

**Exact fix:** Run an authorised fixed-seed playthrough asserting generic planter refusal and the required next-season plow order.

**Regression scenarios:**

- Positive: `potato_planter_4row` is accepted; a generic planter is refused at activation.
- Negative: A season after potato cannot plant until the plow order completes.
## Now-fixed items (removed from the current finding count)

- Crop-scoped `potato_planter_4row`/`potato_harvester_2row` and mandatory plow are live (`machine-capability.ts#headerCoversCrop`, `crop-completion.ts:199-202`).
- `potatoBlightPressure`, `potatoCureOutcome`, `advanceStoredCropQuality` persist storability 0.45–0.95 with 1–12%/30 d loss into graded lots.
- `ware_potato` specialty programme and root-profile no-test-weight path are live.
