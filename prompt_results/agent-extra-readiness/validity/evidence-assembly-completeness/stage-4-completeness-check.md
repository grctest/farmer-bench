# Stage 4 - Completeness check

Question: does `validityEvidenceComplete` require both all nine sections and all passing?

## What works

`validityEvidenceComplete` (`src/farmbench/validity/evidence.ts:374-383`) evaluates the release report first and returns false unless `report.publishable` (every emitted gate passing), then - with the default `requireAllGates = true` - requires `missingMandatoryGateIds(presentGateIds(evidence))` to be empty. `presentGateIds` (`evidence.ts:354-372`) checks the evidence object for V1-V9, V13 (plus V10-V12 when present), and `missingMandatoryGateIds` filters to the mandatory set (`src/farmbench/validity/gates.ts:432-436`). So both conditions hold: all mandatory sections present and all gates passing.

An absent section yields `missing()` = `{pass: false, evidence: 'required evidence was not supplied'}` (`gates.ts:1000-1002`), so `report.publishable` is false even before the presence check.

## What is broken

Nothing in the helper. Its only caller is `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:68-73`); the collection path computes `report.publishable` directly (`scripts/validity-gates.ts:665-667`) without the presence check. That is equivalent for mandatory gates because absent mandatory sections fail the report, but it means two implementations of the same policy can drift.

## Fix

Call `validityEvidenceComplete` in `runCollection` instead of re-deriving `publishable`, or document that `publishable` implies completeness.

Runtime: not re-probed.
