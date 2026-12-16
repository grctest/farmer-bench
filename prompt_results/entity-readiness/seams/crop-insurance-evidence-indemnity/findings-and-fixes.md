# Findings and fixes: crop insurance evidence → indemnity

Evidence: source-verified. No runtime probe was run.

## F-01 (High) Prevented planting and crop loss share no claim identity

- Where: `src/farmbench/engine/finance/insurance-night.ts:156-259` (planted-acre base and fraud test); `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` (`:649-769`).
- Why it matters: PP acres are never planted, so they inflate `insuredAcres` against `plantedAcres` in the fraud test, and the PP payment is not netted against a later indemnity on the same policy/year.
- Fix: subtract paid PP acres from the insured-acre base before the fraud test, and record a shared per-policy/year claim key that both the PP and crop-loss settlements consume.
- Positive regression: a policy with 40% PP acres and 60% planted passes the fraud test and receives PP plus the reduced yield indemnity.
- Negative regression: a second PP event or a crop-loss claim on already-paid PP acres settles zero.

## F-02 (High) PP settlement ignores policy status and coverage-void

- Where: `src/farmbench/engine/insurance-engine.ts:649-769`.
- Why it matters: `settleDuePreventedPlanting` reads only scheduled items; a cancelled/lapsed policy or a missed acreage/sales-closing filing still pays.
- Fix: resolve the policy behind the scheduled item and apply `cropPolicyActiveFor` plus `coverageVoidForFilings` before posting, matching `insuranceSettlementNight`.
- Positive regression: an active, covered policy pays PP.
- Negative regression: a cancelled policy or void coverage drops the item with a notice.

## F-03 (Low) `claimDocumentsComplete` is a caller boolean persisted as evidence

- Where: `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice` (`:1098-1106`).
- Fix: derive the field from `claimDocumentsFiledForCrop` inside the engine and ignore the caller flag.
- Positive regression: filed documents set the flag.
- Negative regression: `documentsComplete: true` with no filed document leaves it false.

## F-04 (Low) Malformed PP items pay without dedupe

- Where: `insurance-engine.ts:533-550`, `:702-705`.
- Fix: refuse an item whose dedupe key cannot be derived instead of falling back to its quantity.
- Positive regression: a well-formed `PP-...` item pays once.
- Negative regression: an item without a derivable key settles nothing and emits a notice.
