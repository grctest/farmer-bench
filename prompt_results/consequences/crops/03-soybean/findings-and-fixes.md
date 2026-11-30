# Findings and fixes — soybean (`soybean`)

## F-SOY-01 — Medium: food-grade/IP fake-label refusal lacks a runtime-probed lot-level proof (still open)

Finding: `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` pays the
50c/75c premium only when `passedSpec` holds, via
`src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` + `#offTypeToleranceMet`
(0.02) over filed documents. The design is contract/document-driven rather than caller-label-driven,
which is correct — but a source-only audit cannot prove a fake lot-level label at the specialty tool
cannot mint premium cash. Evidence class: source-verified (combined behavior unprobed).
Fix: derive `passedSpec` solely from `specialtyIdentityGates` and a harvest-stamped `programmeId` on
the lot in `src/farmbench/tools/registry/markets-specialty.ts`, ignoring caller `grade`/`programme`/
`passedSpec` keys; emit `IDENTITY_GATES_FAILED` on a fake label.
Positive regression: approved SKU with isolation/cleanout/off-type documents and passing sample
settles the full 75c premium once.
Negative regression: caller-supplied `passedSpec: true` with a fake high-oleic label on a commodity
wet lot settles at graded commodity value with no premium cash.

## F-SOY-02 — Medium: dual-role economics require external calibration (still open)

Finding: the 40 lb/ac credit (`soybean.json#nitrogen_credit_lb_ac`) and +2% rotation quality are live
mutations and pollination is a real harvest multiplier, but profitability is not derivable from source;
the reference year is unprofitable on seeds 1–3 and calibration is externally sourced.
Evidence class: committed-artifact.
Fix: supply authoritative fixed-cost/yield inputs and regenerate the reference; keep the bidirectional
profitable-flag check.
Positive regression: flags flip only where recomputed profit clears one cent on all seeds.
Negative regression: hand-set `true` without recomputation fails the check.

## F-SOY-03 — Low: shared advisory aliases can be mistaken for settlement paths (still open)

Finding: `src/farmbench/engine/timing-curves.ts#lodgingLossFactor`,
`src/farmbench/engine/yield.ts#waterStressFactor`, and `src/farmbench/engine/bees.ts#pollinationSensitivityForEffect`
are exported with no production caller; live paths are `lodgingStressFactor`, `etDeficitYieldFactor`
with `#WATER_STRESS_KY`, and the pollination factor. Evidence class: source-verified.
Fix: label the advisory helpers in the crop guide/observation output and point agents at the live
helpers; do not add duplicate multipliers.
Positive regression: irrigated, hived fields show no advisory-driven double credit.
Negative regression: pod-fill water withholding moves yield only via the live Ky/pollination paths.

## Resolved since prior audit

No prior finding is resolved: F-SOY-01 through F-SOY-03 were re-verified against current source and
remain open as re-stated above. Resolved 0, still open 3.

## Verified as current (not findings)

Live, not gaps: N-credit bank with consecutive-soybean guard (`crop.id === 'soybean'` previous check),
`src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop`, canonical pollination factor at flowering
tick and harvest completion, 0.5 bu/ac shatter rule and EMC moisture constants (provisional),
`src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`,
`src/farmbench/engine/drying.ts#effectiveGradeForLot` (soybean 11–13% profile),
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`src/farmbench/engine/timing-curves.ts#contractSettlementMode` / `#CONTRACT_FALLBACK_FACTOR`,
`src/farmbench/engine/scoring.ts#scoreFarmRun`,
`src/farmbench/runner/dispatcher.ts#invokeTool` idempotency. Catalog magnitudes are provisional
(`confidence: low`) estimates.
