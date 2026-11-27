# Stage 4 — Fairness evidence shape

**Verdict: PASS.** The record pins exact values with an explicit null convention; the gate checks each field.

**Doc intent.** `lat.md/design-decisions.md#Evidence over claims`: evidence must be concrete, not asserted.

**Source-verified.** `FairnessModelEvidence` (`src/farmbench/validity/gates.ts:44-57`) has eleven required string/number-or-null fields. `evaluateFairness` (`:275-328`): mismatches are any model whose six hashes or five knobs differ from `models[0]` or whose `seedSetHash` differs from the committed hash (`:283-296`); `knobsSet` requires all five non-null (`:304-314`); `pass` additionally requires a non-empty committed hash and at least one model (`:316-321`). Evidence text enumerates pinning status and mismatched model keys (`:324-327`).

**Runtime-probed.** With a complete model, `gate.withVerifiers.publishable = true`; with `perturbation: null`, V1 failed (`runKnobsPinned=false`). Hash mismatches were not separately probed but are source-verified at `:283-296`.

**Agent impact.** The shape is strong; the missing piece is who fills it (F-02-01) and which knobs it covers (F-02-03).

**Fix.** Keep the shape; add a knob registry so new fields cannot be silently omitted.
