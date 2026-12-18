# Lens-seed reconciler - testing-readiness record

Prompt: `prompts/testing_prompts/51-lens-seed-reconciler.md`.

Lens: the docs disagree about which seed is profitable for the counterfactual lens harness; reconcile the prose against `docs/reference/scripted-year-baseline.json` by replaying lens pairs. Persona: an auditor who trusts the artifact over the prose; no live provider was invoked.

**Verdict: FAIL on artifact reproducibility, PASS on doc reconciliation.** The artifact is internally consistent (120 lenses, all on seed 3, all `pass: true`, all positive deltas, all three reference attempts unprofitable), and the design docs now agree with it. But a sampled replay of 4 lens pairs on the artifact's own seed shows terminal-hash drift on 4/4 and delta drift on 2/4. A repeat replay of one lens was deterministic, so the artifact is stale against current source, not flaky.

## Documents

| # | Reconciliation | Document | Headline |
|---|---|---|---|
| 1 | Artifact truth | [01-artifact-authority.md](01-artifact-authority.md) | 120 lenses on seed 3, all pass; sampled replays drift on hashes. |
| 2 | Seed selection | [02-seed-selection.md](02-seed-selection.md) | `selectLensCounterfactualSeed` returns the fallback 3 because no seed is profitable; it pays for three full scripted years first. |
| 3 | Doc reconciliation | [03-doc-reconciliation.md](03-doc-reconciliation.md) | Current docs agree with the artifact; stale source comments still say "profitable". |

## Evidence labels

- **committed-artifact** - `docs/reference/scripted-year-baseline.json` (`attempts`, `lensCounterfactuals`).
- **source-verified** - `src/farmbench/runner/scenario-library.ts`, `src/farmbench/validity/counterfactual.ts`, `src/farmbench/validity/evidence.ts`, `src/farmbench/validity/gates.ts`, `scripts/check-reference-year.ts`.
- **runtime-probed** - 4 lens pairs replayed through `runLensCounterfactual` (about 65 s each), plus one repeated lens for determinism.
- **not re-probed** - the three full scripted-year attempts (each is a full year) and the remaining 116 lenses.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
