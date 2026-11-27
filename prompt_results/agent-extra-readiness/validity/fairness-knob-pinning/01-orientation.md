# Stage 1 — Orientation

**Verdict: PASS.** The design rationale explicitly requires proof by pinned evidence; V1 names the fields an agent should look for.

**Doc intent.** `lat.md/design-decisions.md#Evidence over claims`: "Publication requires collected artifacts, not prose assertions"; V1 "pins the seed-set commitment and every knob the model can see (start state, prompt, rules, tools, settings, inspection, stance, difficulty, observability, perturbation)".

**Source-verified.** `FairnessModelEvidence` (`src/farmbench/validity/gates.ts:44-57`) declares exactly those eleven fields with a doc comment stating null means unset. `evaluateFairness` (`:275-328`) compares each model to the first and requires all five run knobs set. `buildObservation` (`engine/observe.ts:2280+`) is the model-visible projection; it does not itself emit the fairness record. `input-schema-fallbacks.json` enables `get_observation`, `get_field_status`, `get_grid_status` for the agent.

**Runtime-probed.** `gate.missingKnob` proved the gate rejects a null knob; no dispatcher run was performed.

**Agent impact.** The rationale is available, but the agent cannot generate the pinned evidence it is asked to verify.

**Fix.** Auto-collect the evidence (F-02-01).
