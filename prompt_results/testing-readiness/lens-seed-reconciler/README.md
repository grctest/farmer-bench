# Testing prompt: The lens-seed reconciler

Audit of `prompts/testing_prompts/51-lens-seed-reconciler.md` against the current `src/`, `lat.md/`, and `docs/reference/scripted-year-baseline.json` on 2026-12-29. Fixed-seed replays used the dispatcher path; no live model provider was invoked.

## Verdict

**Diverged — the published artifact no longer reproduces, and the "only profitable seeds are graded" claim is false.**

- All three reference seeds still recompute `profitable: false`, so the recorded boolean agrees, but every season behind it has drifted: opening NAV is now 22,178,500¢ (was 35,110,638¢), seed 2 now ends `bankrupt` (was `completed`), and all three `finalHash` values differ.
- Replaying all 120 lens pairs on the recorded seed `3` produced **120/120 careful-hash mismatches, 120/120 control-hash mismatches, 85/120 delta mismatches, and 12/120 `pass` flips** (artifact `pass: true`; replay delta 0¢ and `pass: false`).
- `selectLensCounterfactualSeed()` does not grade only profitable seeds: none of seeds 2, 3, 1 clears the profitability floor, so it returns the fallback seed `3`, which the artifact itself marks `profitable: false`.
- The V5 publication gate passes on artifact-derived evidence even with this drift because it rejects neither a `profitable: false` reference nor stale `lensCounterfactuals`; `evaluateValidityGates` has no lens-counterfactual check at all.

## Post-implementation verdict (2026-12-31)

The lens-harness and publication-gate defects are fixed and enforced: crop-yield lenses now price a positive delta, the seed-selection copy states the relative-delta-fixture contract, V5 and the reference-sample gate verify the lens ledger, and the drift checker covers `proxy` and equal arm hashes.

**One item is Blocked:** the committed `docs/reference/scripted-year-baseline.json` was not regenerated (forbidden for this task). It still records 120 lenses and pre-fix hashes/NAV, while the live catalog has 122. `bun scripts/check-reference-year.ts` therefore remains red, and `referencePolicyEvidenceFromArtifact()` fails closed (`null`) so V5 cannot pass on the stale artifact. Regenerating with `bun run reference:year` is required in a normal environment; every other defect listed in `findings-and-fixes.md` is implemented and tested.

## Check results

| Check | Result | Evidence |
|---|---|---|
| Profitable flags | Flags match (`false`), seasons drift | seeds 1/2/3 recomputed; opening NAV and hashes differ; seed 2 flips to `bankrupt` |
| Seed selection | Fails stated intent | all seeds unprofitable → `selectLensCounterfactualSeed()` returns fallback `'3'`, which is unprofitable |
| Delta sign | 12 lenses fail; 85 deltas drift | 12 crop-yield lenses recompute delta 0¢; 108 remain positive |
| Terminal hashes | 0/120 exact matches | every `carefulHash` and `controlHash` drifted |
| Doc reconciliation | Source/UI "profitable seed" claims wrong | artifact `attempts[2]` marks seed 3 `profitable: false`, `profitCents: -16,597,981` |
| Publication gates | Pass stale artifact | `evaluateValidityGates({v5}, {verifyReference})` → V5 `pass: true`; lens entries unchecked |

## Evidence classes

- `source-verified` — cited `lat.md` sections and source symbols read in the current tree.
- `runtime-probed` — fixed-seed `runScriptedFarmYears` seasons (seeds 1–3) and all 120 `runLensCounterfactual` pairs on seed 3, plus a live `evaluateValidityGates` V5 probe.
- `artifact-derived` — `docs/reference/scripted-year-baseline.json` parsed directly.
- No live model provider was invoked. No `src/`, test, catalog, config, or `lat.md/` file was modified; `prior/` and `probes/` were left untouched.

## Report contents

- [verification.md](verification.md)
- [01-artifact-authority.md](01-artifact-authority.md)
- [02-seed-selection.md](02-seed-selection.md)
- [03-doc-reconciliation.md](03-doc-reconciliation.md)
- [04-delta-signs.md](04-delta-signs.md)
- [05-terminal-hashes.md](05-terminal-hashes.md)
- [06-codebase-reality.md](06-codebase-reality.md)
- [07-full-lens-replay.md](07-full-lens-replay.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Seed attempts were recomputed with `runScriptedFarmYears(seed, 1, 'dispatcher', undefined, { allFields: true })` for seeds `'1'`, `'2'`, `'3'`.
- All 120 lens pairs were recomputed with `runLensCounterfactual(lensId, '3')` (the seed recorded for every artifact entry), in parallel worker processes.
- Results were compared field by field to `docs/reference/scripted-year-baseline.json`; no artifact was regenerated or edited.

