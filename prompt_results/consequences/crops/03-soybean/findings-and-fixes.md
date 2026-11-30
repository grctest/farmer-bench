# Findings and fixes — soybean (`soybean`)

Severity per shared contract: Critical (state corruption / crash / money mint / core-loop blocker), High (major missing consequence / exploitable bypass / valuation failure), Medium (partial mechanic / hidden state / material friction), Low (localized drift). Every finding has an exact symbol fix and paired regressions.

## F-SOY-01 — Medium: food-grade/IP premium lacks a runtime-probed fake-label refusal

**Finding.** `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` pays the 50¢/bu `ip_soybean` or 75¢/bu `high_oleic_soybean` premium only when `passedSpec` is true, and `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` plus `#offTypeToleranceMet` (0.02) validate filed documents. The gate is contract/document-driven rather than a caller-supplied lot label, which is the correct design, but a source-only audit cannot prove that a fake lot-level label at the specialty tool cannot mint premium cash. Evidence class: source-verified (combined behaviour not probed).

**Fix.** Add a lot-level provenance check in `src/farmbench/tools/registry/markets-specialty.ts` that derives `passedSpec` solely from `specialtyIdentityGates` and a lot-carried `programmeId` stamped at harvest, ignoring any caller-supplied `grade`/`programme`/`passedSpec` key; emit `IDENTITY_GATES_FAILED` on a fake label.

**Negative regression.** Attempt a specialty sale with a caller-supplied `passedSpec: true` and a fake `high_oleic_soybean` label on a commodity wet lot; assert no premium cash posts and the lot settles at graded commodity/feed value.

**Positive regression.** Plant an approved SKU, file isolation/cleanout/off-type documents with a passing sample; assert the full 75¢/bu premium posts once.

## F-SOY-02 — Medium: dual-role economics require external calibration

**Finding.** The 40 lb/ac N credit (`catalog/data/crops/soybean.json#nitrogen_credit_lb_ac`) and +2% rotation quality are live soil/quality mutations, and pollination is a real ±3.75% harvest multiplier (`src/farmbench/engine/bees.ts#pollinationFactor` with sensitivity 0.25). Whether the harvest-plus-rotation role is profitable is not derivable from source: fixed-cost/yield calibration is externally sourced and the committed reference year is unprofitable on seeds 1 (−23,045,970), 2 (−27,508,202), 3 (−16,597,981) cents. Evidence class: committed-artifact.

**Fix.** Supply calibrated fixed-cost/yield inputs from an authoritative source and regenerate `docs/reference/scripted-year-baseline.json`; keep `scripts/check-reference-year.ts` verifying `profitable` flags bidirectionally.

**Negative regression.** Recompute profit from persisted score components under current calibration and assert published `profitable:false` flags hold; a hand-set `true` must fail.

**Positive regression.** After authoritative calibration, assert the flag flips only where recomputed profit clears the one-cent floor on all three seeds.

## F-SOY-03 — Low: shared advisory aliases can be mistaken for soybean settlement paths

**Finding.** `src/farmbench/engine/timing-curves.ts#lodgingLossFactor` and `src/farmbench/engine/yield.ts#waterStressFactor` are exported with no production caller; live soybean paths are `src/farmbench/engine/yield.ts#lodgingStressFactor` and `#etDeficitYieldFactor` with `#WATER_STRESS_KY`. The prompt lists both as anchors, so treating them as live would overstate consequence. Likewise `src/farmbench/engine/bees.ts#pollinationSensitivityForEffect` has one observability caller; the live pollination yield effect is `#pollinationFactor`. Evidence class: source-verified.

**Fix.** Label the three advisory helpers in `get_crop_guide`/observation output and point agents to the live helpers; do not add duplicate yield multipliers.

**Negative regression.** Withhold pod-fill water and skip hives; assert yield loss comes from `etDeficitYieldFactor` and `pollinationFactor`, and that calling the advisory helpers alone changes no state.

**Positive regression.** Irrigate with adequate hives; assert no advisory helper introduces a second, double-counted credit.

## Verified as current (not findings)

Live and correctly wired, not gaps: `src/farmbench/engine/crop-completion-harvest.ts` N-credit bank with consecutive-soybean guard (`crop.id === 'soybean' && previous !== 'soybean'`, credit `40 × 1.12085` kg/ha), `src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop` fallback, `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor` at both flowering tick and harvest completion, `src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre` (0.5 bu/ac rule) and `#soybeanEmcMoisturePct`, `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`, `src/farmbench/engine/drying.ts#effectiveGradeForLot` with the soybean profile (safe 11–13%, severe 18%), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/timing-curves.ts#contractSettlementMode`/`#IP_BACKED_SOYBEAN_PROGRAMMES`/`#CONTRACT_FALLBACK_FACTOR`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/runner/dispatcher.ts#invokeTool` idempotency. All catalog magnitudes remain provisional (`confidence: low`) estimates; the soybean GDD, drydown rate and shatter rule are registered provisional constants in `src/farmbench/catalog/provisional.ts` and `src/farmbench/catalog/source-register.ts`.
