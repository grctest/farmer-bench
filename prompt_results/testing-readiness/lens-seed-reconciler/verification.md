# Verification - lens-seed reconciler

## Verified

- Artifact read with `jq`: `attempts` (3 rows, all unprofitable), `lensCounterfactuals` (120 rows, all seed 3, all pass, all positive deltas).
- Source read: `runner/scenario-library.ts` (seed constants, selector, profitability probe, run/publish/assert), `validity/counterfactual.ts` (`multiSeedLensResults`), `validity/evidence.ts` (`buildValidityEvidence`), `validity/gates.ts` (`evaluateReference`), `scripts/check-reference-year.ts` (floor, bounded lens mode, drift loop).
- Docs read: `lat.md/validity-evidence.md`, `lat.md/scoring.md`, `lat.md/validity.md`, `lat.md/scripts-and-tooling.md` (lens paragraph), root `README.md`.
- Runtime: `bun /tmp/opencode/probe51.ts` replayed artifact indices 0, 1, 60 and 119 on seed 3 through `runLensCounterfactual` + `publishLensCounterfactual`; `bun /tmp/opencode/probe51b.ts` replayed index 119 twice for determinism. Each replay took about 60-72 s.

## Not verified

- The remaining 116 lens pairs were **not re-probed**: 120 pairs at about 65 s each is over two hours, which the brief's compute restriction rules out.
- The three scripted-year attempts (`finalHash`, profit, NAV) were **not re-probed**: each is a full 365-day run and the artifact's own flags are the committed evidence.
- `bun run reference:check` was **not run** (benchmark/reference script and full multi-year replay).
- Seed-selection cost was **source-verified only**; I did not time a selector call.
