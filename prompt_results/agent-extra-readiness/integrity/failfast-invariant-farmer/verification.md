# Verification and method

## Scope

- Project: `/workspace/farmer-bench` (FarmBench), current `realism_v1` tree.
- Lens: the fail-fast invariant hub at every mutation boundary.
- Fixed setup for any cited probe: `--seed 1`, 365-day season, public tool surface.

## What was done

- Read `README.md`, `lat.md/invariants.md`, `lat.md/state-model.md`, `lat.md/error-model.md`, `lat.md/engine-support.md` (the focus docs), plus the repo's prior static audit `prompt_results/testing-readiness/invariant-violation-probe/` for hypotheses.
- Traced every `assertStateInvariants` caller in `src/` (grep + source reading), the dispatcher commit gate, the tick/facade validate decision, the effects and scheduler commits, the persisted-read path, and the canonical envelope helpers.
- Re-verified each finding at its cited source location before recording it; prior-audit claims that could not be re-verified were not copied.

## Evidence classes

- **source-verified** - a file/symbol pair with its live-caller chain, proven by reading the code. This is the only evidence class used for findings in this run.
- **fixed-seed dispatcher probe** - the prompt's alternative evidence class. Not used: the overnight re-run rules forbid running the app, dispatcher probes or the full test suite.

## Not probed (environment restriction, not a source finding)

- No `--seed 1` dispatcher run, no 365-day season execution, no test suite, no live model provider.
- Runtime behavior is marked **not re-probed** throughout; claims about runtime are limited to what the source provably does (e.g. a thrown `TypeError` propagates, a rejected envelope is returned without committing).
- No EIO/mount errors were encountered while reading or writing this target folder. No path was skipped.

## Reading limits

- `lat.md` focus docs were read in full; the remaining non-test `lat.md` files were consulted only where a stage needed them (all were readable).
- Source files were read at the cited line ranges; where a file is large (e.g. `invariants.ts`, 1746 lines), only the hub composition and the cited validators were read in full.
