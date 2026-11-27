# Stage 6 — Missing-section probe

**Verdict: PASS.** Dropping the V1 section (or nulling a knob within it) fails closed.

**Doc intent.** `lat.md/validity.md`: "A missing gate section is rendered as a failing gate, not skipped."

**Source-verified.** `ValidityEvidence.v1` is optional (`gates.ts:152-155`); `evaluateValidityGates` uses `missing()` when it is absent (`:193-201`, `:522-524`). With a section present but a null knob, `knobsPresent` is false and V1 fails (`:304-321`). `validityReleaseReport` requires all gates to pass (`:250-259`). `evaluatePublicationGate` additionally requires verifier satisfaction (`publish-gate.ts:48-49`).

**Runtime-probed.** `gate.missingKnob`: `publishable:false`, V1 evidence `"runKnobsPinned=false"`. `gate.noVerifiers` (relevant to the same V1) failed with `"verifier missing"`. A fully absent V1 was not separately probed but is source-verified.

**Agent impact.** Good fail-closed behavior; the weakness is upstream assembly, not gate evaluation.

**Fix.** None to the gate. Ensure a regression test covers both "section absent" and "knob null" variants.
