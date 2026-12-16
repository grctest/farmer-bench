# Lens-seed reconciler - testing-readiness record

Prompt: `prompts/testing_prompts/51-lens-seed-reconciler.md`.

Lens: docs disagree about which seed is profitable for the counterfactual lens harness; reconcile the prose against `docs/reference/scripted-year-baseline.json`. Persona: an auditor who trusts the artifact over the prose; no live provider was invoked.

**Verdict: PASS WITH NOTES.** The committed artifact is internally consistent: 120 lenses, all recorded on seed 3, all with positive careful-minus-control deltas and `pass: true`, distinct terminal hash pairs, and all three reference attempts (`seeds: ["1","2","3"]`) marked unprofitable. The docs and code comments that call a seed "profitable" are wrong; `lat.md/validity-evidence.md` and `lat.md/scoring.md` state the true situation.

## Documents

| # | Reconciliation | Document | Headline |
|---|---|---|---|
| 1 | Artifact truth | [01-artifact-authority.md](01-artifact-authority.md) | All 120 lenses on seed 3, all pass, all seeds unprofitable. |
| 2 | Seed selection | [02-seed-selection.md](02-seed-selection.md) | `selectLensCounterfactualSeed` falls back to 3; nothing is graded on a profitable seed. |
| 3 | Doc reconciliation | [03-doc-reconciliation.md](03-doc-reconciliation.md) | Which claims are wrong and what settles each. |

## Evidence labels

- **committed-artifact** - `docs/reference/scripted-year-baseline.json` (read and summarized).
- **source-verified** - `src/farmbench/runner/scenario-library.ts`, `scripts/check-reference-year.ts`.
- **runtime-probed** - none: replaying every lens pair means 240 scripted years; that is a full reference replay, not a targeted test.
- **historical** - earlier `CHANGELOG.md` prose about a profitable-seed check.

See [findings-and-fixes.md](findings-and-fixes.md).
