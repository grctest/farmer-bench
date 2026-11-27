# Stage 8 — Evidence and settlement

**Verdict: PARTIAL.** The gate's fairness verdict is observable in-process and fails closed, but a fixed-seed season does not generate the pinned evidence and no season probe was run here.

**Doc intent.** `lat.md/design-decisions.md#Evidence over claims` and `lat.md/validity.md#Publication gates`.

**Source-verified.** The V1 verdict string (`gates.ts:324-327`) names commitment verification, model count, `runKnobsPinned` and mismatched model keys — verdict is reviewable, not a bare boolean. It is consumed by `validityReleaseReport` → `evaluatePublicationGate` → CLI. `buildObservation` does not expose it. `collectAutomatedValidityEvidence` omits V1 (F-02-01).

**Runtime-probed.** V1 passed/failed exactly with supplied knob values in the Node probe; null knob failed, complete record passed with real verifiers. No seed-1 season, no `bun run` command was executed (bun absent), so no claim about what a real season's evidence would contain.

**Agent impact.** An agent cannot settle "my fairness is pinned" from play; it can only trust an operator-supplied artifact.

**Fix.** Automate collection and expose status (F-02-01/F-02-04).
