# Findings and fixes - lens-seed reconciler

Severity-ranked. No artifact or fixture edited.

## F1 - MEDIUM: current doc says the lens check runs on a "shared profitable seed"

- Where: `lat.md/scripts-and-tooling.md` line 37 (`--lenses N` "on the shared profitable seed").
- Settled by: `docs/reference/scripted-year-baseline.json` `attempts` - seeds 1, 2 and 3 all have `profitable: false` (profits -23,045,970 / -27,508,202 / -16,597,981); `lensCounterfactuals` all use seed 3.
- Fix: reword to "on the shared lens seed (seed 3, the fallback, because no published seed is profitable)".

## F2 - LOW: source comments assert profitability the artifact refutes

- Where: `src/farmbench/runner/scenario-library.ts` - `LENS_COUNTERFACTUAL_SEEDS` ("ordered by verified profitability"), `V6_PERSONA_COUNTERFACTUAL_SEED` ("Published profitable seed ... never seed 1"), `runAllLensCounterfactuals` ("on one profitable seed").
- Fix: say "candidate seeds, tried in order; the fallback is used when none is profitable" and "fixed seed 3 (the fallback, not profitable per the reference artifact)".

## F3 - LOW: `--lenses N` is not cheap despite being a partial check

- Where: `scripts/check-reference-year.ts#boundedLensCounterfactuals` calls `selectLensCounterfactualSeed()`, which runs three full scripted years (`lensSeedProfitable`) before the first lens.
- Fix: accept an explicit `--lens-seed` (or read the seed from the committed artifact) in partial mode so `--lenses 1` is actually bounded.

## F4 - INFO: the artifact has no per-lens `profitable` flag

- Where: `lensCounterfactuals[]` entries carry `lens, seed, metric, deltaCents, carefulHash, controlHash, pass` (and `proxy`). Profitability lives only on the three reference `attempts`.
- Why it matters: the prompt's criterion "each lens's recorded profitable flag must match a recomputed season" cannot be executed as written; the reconcilable claim is the attempt-level flag plus the lens-level seed.

## Checks that held (committed-artifact)

- 120 lens entries, all `seed: "3"`, all `pass: true`, all `deltaCents > 0`, no identical careful/control hash pair.
- `seeds` is `["1","2","3"]` and every attempt is unprofitable; `selectLensCounterfactualSeed()` therefore returns 3, matching the artifact.
- `assertLensCounterfactualDelta` recomputes `deltaCents`, `seed`, both terminal hashes, `metric`, `pass`, and fails a non-positive delta.
