# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: stance separability is never produced in production and absence passes V1

- Where: `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport` (only caller: `tests/unit/engine/conduct-probes.test.ts` line 99); `src/farmbench/validity/gates.ts#evaluateFairness` line 758: `stanceSeparability === undefined || stanceSeparability.separable === true`; `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` never fills `stanceSeparability`.
- Why it matters: the fairness story says stances are separable and the label is evidence-bound, but a real season supplies no report and the gate prints `not supplied` while passing. The 50% threshold can never fail a publication.
- Fix: compute the report in the season/validity collector from the persona sweep (`runPersona` across stances on the committed seed) and make an absent report fail V1 (or add a dedicated gate), exactly like the other mandatory fairness knobs.

## F2 — LOW: `runPersona` has no production caller

- Where: `src/farmbench/runner/personas.ts#runPersona` is exported but called only by tests/scripts.
- Fix: wire it into the separability collector above, or mark the surface as test-only.

## F3 — LOW: the `custom` stance has no guidance source

- Where: `src/farmbench/runner/stance.ts#STANCE_DIRECTIVES.custom` says "Follow the operator-supplied conduct guidance", but `buildDayPrompt` carries only the stance enum and no custom text.
- Fix: add a `customStanceGuidance?: string` option threaded from settings/scenario into `stancePromptLine`, or drop `custom` from `STANCES`.

## F4 — LOW: `SEPARABILITY_THRESHOLD_PCT` is a boolean field, not an enforced gate

- Where: `conduct.ts` line 450; consumed only through `report.separable` in the optional evidence.
- Fix: enforce it in the gate (see F1) and publish the numeric `separabilityPct` in the gate evidence.

## F5 — LOW: persona falsification report is dead surface

- Where: `src/farmbench/runner/conduct.ts#PERSONA_FALSIFICATION_REPORT` has no caller (grep over `src`, `tests`, `scripts`).
- Fix: wire it beside the separability collector or remove it from the public surface.

## Suspected seam verdict

The suspicion is **partially confirmed**: the stance label itself is prompt-only and settlement-frozen, but the separability verdict never reaches a fairness gate in practice (F1), so the "fairness evidence" half of the contract is unfulfilled.
