# Fairness knob pinning readiness audit

Lens: whether fairness evidence pins every knob that can change what a model sees, and whether publication fails closed when one evidence section is missing.

## Overall verdict

**Partially functional.**

- Technical result: V1 genuinely pins the seed-set commitment, start state, prompt, rules, tools, settings and the five run knobs (inspection probability, stance, difficulty, observability, perturbation), and all-null knobs no longer pass (`src/farmbench/validity/gates.ts:51-64`, `653-743`; `lat.md/validity.md:73`). The suspected seam "every evidence section is optional yet publication should fail closed" is **half confirmed**: missing mandatory sections do fail closed (`gates.ts:469-533`), but conditional V12 is omitted rather than failed (`gates.ts:534-551`) - V11 is materialized from the production verifier on the publication path - and that omission is explicitly documented (`lat.md/design-decisions.md:63`).
- The concrete gap is **coverage of the knob inventory**: `FairnessModelEvidence` has no catalog hash, even though the catalog changes what a model sees and `detectAdapterDrift` treats a catalog-hash change as a drift dimension. It also has no calibration binding (calibration is a separate V8 section, not per-model fairness evidence).
- Economic result: **not re-probed** (fixed setup: seed 42, standard diversified farm, 365 days).
- Enhancement pass: verdict `Partially functional -> Partially functional` (unchanged). Counts: 4 confirmed, 2 corrected, 0 invalidated, 0 new.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | `stage-1-orientation.md` | Fully functional |
| 2. Knob inventory | `stage-2-knob-inventory.md` | Partially functional |
| 3. Evidence assembly | `stage-3-evidence-assembly.md` | Partially functional |
| 4. Fairness evidence shape | `stage-4-fairness-evidence-shape.md` | Partially functional |
| 5. Coverage check | `stage-5-coverage-check.md` | Partially functional |
| 6. Missing-section probe | `stage-6-missing-section-probe.md` | Partially functional |
| 7. Publication attempt | `stage-7-publication-attempt.md` | Partially functional |
| 8. Evidence and settlement | `stage-8-evidence-settlement.md` | Not verifiable |

Findings: `findings-and-fixes.md` (0 High, 4 Medium, 2 Low). Method: `verification.md`.

## Source map

- Fairness record and gate: `src/farmbench/validity/gates.ts`
- Disclosure/parity: `src/farmbench/validity/disclosure.ts`
- Publication path: `src/farmbench/validity/publish-gate.ts`, `scripts/release.ts`
- Design docs: `lat.md/design-decisions.md`, `lat.md/validity.md`, `lat.md/validity-evidence.md`
