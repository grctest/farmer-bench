# Findings and fixes: Potatoes (`potato`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every finding is source-verified; no finding depends on a runtime probe that was not run.

## F-POT-01 - CONTRACT_GATED_CROPS is a price fallback, not a hard prerequisite

**Severity**: High. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/timing-curves.ts#CONTRACT_GATED_CROPS aliases CONTRACT_DISCOUNTED_CROPS; contractSettlementMode returns spot_fallback and CONTRACT_FALLBACK_FACTOR=0.8. Source comment explicitly says there is no hard no-sale gate. Potato is a member.

**Fix**: Rename the outward label and correct the design text; enforce a hard gate only if intended.

**Regression scenarios**: Positive: uncontracted potato settles at 0.8x reference. Negative: a forged buyer label cannot claim full price.

## F-POT-02 - Cure temperature bands disagree across catalog, prompt and implementation

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: catalog/data/grain-handling.json potato handling_notes prescribes cure at 10-15 C and 95% RH for 10-14 days; the prompt states 13-16 C; src/farmbench/engine/crop-quality.ts#potatoCureOutcome derives curingDays from soil temperature banded at >25 / >20 / >=7 C, not from a 13-16 C cure window.

**Fix**: Pick one published cure band, drive potatoCureOutcome from it, and align the handling note and prompt.

**Regression scenarios**: Positive: a 14-day cure in the published band reaches US No.1. Negative: an uncured lot is downgraded.

## F-POT-03 - Pollination flag fs25_boosted is live but agronomically vestigial for a tuber crop

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: catalog/data/crops/potato.json pollination_effect="fs25_boosted"; bees.ts#CROP_POLLINATION.potato=[0.5,0.5] with a live hivePollinationFactor caller. There is no crop-scoped hive requirement surfaced as a potato decision in the persona prompts.

**Fix**: Either document the boost as a catalog-inherited advisory seam or remove the flag from potato and the pollination table.

**Regression scenarios**: Positive: no caller-supplied hive label changes yield. Negative: bookkeeping stays consistent if the flag is removed.

## F-POT-04 - Crop-scoped machine and mandatory-plow gates not runtime-probed

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: src/farmbench/engine/scheduler/machine-capability.ts#headerCoversCrop and src/farmbench/engine/crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS include potato - source-verified. No dispatcher probe of a generic planter refusal or next-season plow requirement was run.

**Fix**: Probe a generic planter/harvester assignment and an unplowed following season.

**Regression scenarios**: Positive: potato_planter_4row/harvester_2row bind. Negative: generic machines and missing plow are refused.
