# Findings and fixes - lens-seed reconciler

Ranked by severity. No artifact or fixture edited.

## F1 - HIGH: the committed lens artifact no longer reproduces against current source

- **Evidence class:** runtime-probed, committed-artifact.
- **Where:** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` versus `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` (896-936); the consumer that would fail is `scripts/check-reference-year.ts#assertLensCounterfactualDelta` (989-1022, called at 343-357).
- **Observed:** 4 of 4 sampled lens pairs replayed on the artifact's own seed 3 drifted on `carefulHash` and `controlHash`; 2 of 4 also drifted on `deltaCents` (54,392 → 52,440 for heavy-rain-crusting-farmer; 142,479 → 131,624 for rainfall-regime-farmer). `pass` remained true and deltas stayed positive. Replaying lens 119 twice produced identical results, so this is not run-to-run nondeterminism.
- **Why it matters:** the artifact is the authority the dashboard and validity evidence cite, and `bun run reference:check` is part of the `check` chain. With this drift the full reference check fails, and any published claim derived from the stored hashes is not reproducible from current code. Regenerating the artifact without understanding the cause would hide a real engine change.
- **Fix:** run `bun run reference:check` to enumerate every drifted lens, then regenerate with `bun run reference:year` only after reviewing the diff. If the drift is intentional engine evolution, record the engine-version change beside the artifact; if not, bisect the lens driver change. Add a cheap CI subset (`--lenses N`) so drift is caught before a full replay.
- **Regression scenario:** positive - a clean artifact replays every sampled lens with matching hashes and delta. Negative - a committed hash that no longer replays must fail, not be silently accepted.

## F2 - MEDIUM: seed selection pays for three full scripted years before any lens

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/runner/scenario-library.ts#selectLensCounterfactualSeed` (867-872) and `#lensSeedProfitable` (856-864), called by `#runAllLensCounterfactuals` (939-948) and by `scripts/check-reference-year.ts#boundedLensCounterfactuals` (79-88).
- **Why it matters:** the committed artifact already records that no candidate seed is profitable, yet every fresh process re-runs seeds 2, 3 and 1 for a full year each before running the first lens. `--lenses 1` is therefore not a cheap partial check: it costs three scripted years plus one lens (about 65 s in the sample).
- **Fix:** accept an explicit `--lens-seed` (or read the recorded seed from the artifact) in partial mode, and let the selector short-circuit when a caller supplies a seed. Keep the profitability probe for full runs that need to choose.

## F3 - LOW: source comments still call the lens seed "profitable"

- **Evidence class:** committed-artifact, source-verified.
- **Where:** `src/farmbench/runner/scenario-library.ts` line 825 ("ordered by verified profitability"), line 828 (fallback comment), line 938 ("on one profitable seed"), line 950 ("Published profitable seed ... never seed 1").
- **Why it matters:** the artifact shows all three seeds unprofitable; the comments mislead a reader into thinking profitability was verified. The design docs were already corrected.
- **Fix:** reword to "candidate seeds, tried in order; seed 3 is the fixed fallback when none is profitable" and "fixed seed 3 (the fallback, not profitable per the reference artifact)".

## F4 - INFO: the artifact has no per-lens `profitable` flag

- **Evidence class:** committed-artifact.
- **Where:** `docs/reference/scripted-year-baseline.json#lensCounterfactuals[*]` carries `lens, seed, metric, deltaCents, carefulHash, controlHash, pass` (and optional `proxy`).
- **Why it matters:** the prompt's per-lens profitability criterion cannot be executed as written; only attempt-level profitability and lens-level `pass`/`seed` exist.
- **Fix:** if per-lens profitability is intended, publish it explicitly; otherwise clarify the prompt/contract to the existing fields.

## Checks that held

- All 120 lens entries use seed 3, have `pass: true`, `deltaCents > 0`, and distinct careful/control hashes.
- All three reference attempts are unprofitable and their profits are negative; `selectLensCounterfactualSeed()` therefore returns 3, matching every recorded lens seed.
- `assertLensCounterfactualDelta` recomputes `deltaCents`, `seed`, both terminal hashes, `metric` and `pass`, and fails a non-positive delta.
- `multiSeedLensResults` refuses to mark a synthetic (unmeasured) row as passing.
