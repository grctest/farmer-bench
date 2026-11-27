# Stage 4 — Gate evaluation

**Verdict: PASS.** Every gate id is exercised; missing sections fail closed; V10 is conditional on ranking evidence.

**Doc intent.** `lat.md/validity.md#Publication gates`: "V1–V9 … plus conditional V10"; `lat.md/design-decisions.md#Evidence over claims`: "Every evidence section is optional and a missing one fails closed".

**Source-verified.** `evaluateValidityGates` (`src/farmbench/validity/gates.ts:188-244`) returns an array with explicit `gate('V1', …)` through `gate('V9', …)` (`:192-239`) and spreads V10 only when `evidence.v10 !== undefined` (`:240-242`). Each absent section uses `missing()` (`:522-524`) with `pass:false`. Sub-evaluators: fairness `:275-328`, outcomes `:331-371`, archives `:374-407`, golden `:410-423`, reference `:426-439`, exploits `:442-452`, dominance `:459-469`, calibration `:476-497`, security `:500-511`. Each result carries its own evidence string (`gate()`, `:514-519`).

**Runtime-probed.** `gate.allIds` returned the nine ids; with `v10` absent it was not emitted; with complete evidence all gates passed. With a nulled fairness knob, V1 failed with `runKnobsPinned=false` (see fairness/02).

**Agent impact.** No evaluation gap; the remaining gap is provenance of the evidence itself (F-01-02).

**Fix.** Derive iteration from `Object.keys(GATE_NAMES)` to avoid two edit points (F-01-04).
