# Findings and fixes: Potatoes (`potato`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every current finding is **source-verified** against the checked-out source; no finding depends on a runtime probe that was not run. Items previously reported but now fixed are listed at the end and are not counted as current findings.

## F-POT-01 - CONTRACT_GATED_CROPS is a price fallback, not a hard prerequisite

**Severity**: High. **Evidence class**: source-verified.

**Evidence**: timing-curves.ts#CONTRACT_GATED_CROPS aliases CONTRACT_DISCOUNTED_CROPS; contractSettlementMode returns 'spot_fallback' and the source comment explicitly says 'no hard no-sale gate'. Potato is a member; the prompt asserts a signed buyer is a real prerequisite.

**Fix**: If a hard prerequisite is intended, add a fail-closed sale gate keyed on signed-buyer state; otherwise correct the prompt to priced-fallback semantics.

**Regression scenarios**:

- Positive: a contracted potato lot earns the full band
- Negative: an uncontracted lot takes the 0.8x fallback and cannot earn the premium

## F-POT-02 - Cure temperature bands disagree across catalog, prompt and implementation

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: grain-handling.json potato handling_notes prescribes cure at 10-15 C and 95% RH for 10-14 days; the prompt states 13-16 C; crop-quality.ts#potatoCureOutcome derives curingDays from soil-temperature bands >25/>20/>=7 rather than a 13-16 C cure window.

**Fix**: Reconcile one published cure band and drive potatoCureOutcome.curingDays from it.

**Regression scenarios**:

- Positive: a lot cured 12 days at 14 C reaches US No.1
- Negative: a lot cured outside the published band loses storability

## F-POT-03 - Pollination flag fs25_boosted is live but agronomically vestigial for a tuber crop

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: crops/potato.json#pollination_effect='fs25_boosted'; bees.ts#CROP_POLLINATION.potato=[0.5,0.5] with a live canonicalPollinationFactor caller in crop-completion.ts. There is no crop-scoped hive requirement surfaced as a potato decision.

**Fix**: Either gate the boost out for root/tuber crops or surface a genuine hive decision; otherwise mark it deprecated for potato in the catalog.

**Regression scenarios**:

- Positive: removing the hive seam does not change tuber yield
- Negative: an enabled boost is reflected in a documented, observable decision

## F-POT-04 - Crop-scoped machine and mandatory-plow gates not runtime-probed

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: scheduler/machine-capability.ts#headerCoversCrop and crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS include potato. No dispatcher probe of a generic planter refusal or next-season plow requirement was run.

**Fix**: Run an authorised fixed-seed playthrough asserting generic planter refusal and a required next-season plow order.

**Regression scenarios**:

- Positive: potato_planter_4row is accepted and a generic planter is refused
- Negative: the season after potato cannot plant until a plow order is completed

## Now-fixed items (removed from the current finding count)

- Crop-scoped potato_planter_4row / potato_harvester_2row and mandatory plow are registered in scheduler/machine-capability.ts#headerCoversCrop and crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS.
- potatoBlightPressure, potatoCureOutcome and advanceStoredCropQuality persist storability 0.45-0.95 with 1-12% loss per 30 days into graded lots.
- `ware_potato` specialty programme resolves with cure/identity/grade gates; cwt units and a root profile with no test weight are live.
