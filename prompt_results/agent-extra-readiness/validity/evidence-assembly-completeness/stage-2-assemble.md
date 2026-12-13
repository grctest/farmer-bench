# Stage 2 - Assemble

Question: call `buildValidityEvidence` with a partial input; are absent sections left absent rather than defaulted?

## What works

`buildValidityEvidence` (`src/farmbench/validity/evidence.ts:109-178`) spreads each section only when its input is defined: `v2` only when `input.outcomes !== undefined`, `v4` only when `golden` is supplied, and so on. There is no default object for an absent section. `normalizeEvidenceInput` (`evidence.ts:253-350`) accepts flat inputs or a nested `evidence` object with v1-v13 keys and rejects non-object v\d+ sections (`evidence.ts:263-276`), folding them into the same shape.

## What is broken

Nothing: absence is preserved. The downstream consequence is correct (a missing section becomes a failing gate), see stage 4.

## Fix

None.

Runtime: not re-probed.
