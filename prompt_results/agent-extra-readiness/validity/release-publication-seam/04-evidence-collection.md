# 04 — Evidence collection

## Question

Trace collecting season evidence; does it include V1–V9 status and dominance
seeds?

## What works (source-verified)

- `collectSeasonEvidence`
  ([src/farmbench/season/reports.ts:508](/workspace/farmer-bench/src/farmbench/season/reports.ts:508))
  takes `dominanceSeeds = 4`, rejects any value `< 4` with
  `RangeError('season validity evidence requires at least 4 dominance seeds (V7 minimum)')`,
  then runs `checkSeasonAttemptArchives`, `collectExploitSuiteEvidence` and
  `collectDominanceEvidence(dominanceSeeds)`, and folds them through
  `seasonValidityEvidencePass` (archives pass, all exploits pass, strategies ≥ 4,
  seeds ≥ 4, no obvious risk-free dominant).
- It is a producer for the publication path: `runSeasonCli` calls it
  ([src/farmbench/season/cli.ts:302](/workspace/farmer-bench/src/farmbench/season/cli.ts:302))
  and `runSeasonEvidenceCli` calls it (`season/cli.ts:537`), emitting the
  `{v3, v6, v7}` fragment that `farmbench season --validity-evidence` consumes.
- Dominance seed count is part of the returned evidence (`evidence.dominance.seeds`),
  and the V7 gate independently requires `seeds >= 4` and `strategies >= 4`
  (`evaluateDominance`, [src/farmbench/validity/gates.ts:1113](/workspace/farmer-bench/src/farmbench/validity/gates.ts:1113)).

## Probe results (seed 1)

`probes/probe-dominance-seam.seed1.out`:

- `collectSeasonEvidence([], 0..3)` → threw
  `season validity evidence requires at least 4 dominance seeds (V7 minimum)`.
- `collectSeasonEvidence([], 4)` → `{strategies: 23, seeds: 4, obviousRiskFreeDominant: false}`
  (the collector default is 4).
- V7 with `seeds = 1, 2, 3` → `v7Pass: false` (`seeds=1` … `recomputed=match`);
  V7 with `seeds = 4` → `v7Pass: true`.
- `seeds = 5` with the production verifier
  (`production-verifiers.ts:140` recomputes `collectDominanceEvidence(4)`) →
  `V7 pass: false`, `evidence: ... seeds=5 ... recomputed=mismatch`.

CLI probes:

- `farmbench season evidence --dominance-seeds 3`
  (`probes/probe-season-evidence-dominance3.err`) → exit 2,
  `--dominance-seeds must be a positive safe integer.`
  (the `intFlag` min is 4 in `parseSeasonEvidenceOptions`).
- `farmbench season evidence --dominance-seeds 4 --out ...`
  (`probes/probe-season-evidence-dominance4.err`) → exit 1,
  `ENOENT: no such file or directory, scandir '.../results'`
  (the result directory was never created — see stage 08).

## What is missing

1. **V1–V9 status is not collected.** The collector returns only three
   sections: archives (`v3`), exploits (`v6`) and dominance (`v7`). There is no
   `v1/v2/v4/v5/v8/v9` assembly and no aggregate gate-status object; the V1–V13
   `ValidityReleaseReport` is computed only later in `runSeasonCli` via
   `validityReleaseReport`. So "evidence collection includes V1–V9 status" is
   false; it returns a partial fragment.
2. **Dominance > 4 is not coherent.** The collector honours the requested
   `dominanceSeeds` (e.g. 5) but the production verifier hardcodes 4, so a
   legitimate 5-seed sweep fails V7 as a recomputation mismatch
   (`production-verifiers.ts:140`).
3. **The collector cannot read a season's saved records** because the result
   directory is never written in the current tree (stage 08), so
   `season evidence` fails before it can evaluate archives.

## Fixes

- Thread the requested `dominanceSeeds` through `ProductionVerifierInput` into
  `createProductionVerifiers` (or compare against `>= 4` only) instead of
  hardcoding `collectDominanceEvidence(4)`.
- If the contract requires V1–V9 status in the evidence collection, return the
  `ValidityReleaseReport` (or its per-gate pass/evidence rows) from
  `runSeasonEvidenceCli` rather than only the `{v3,v6,v7}` fragment.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed-1 CLI + module probe)
- Outcome: dominance evidence and its four-seed floor work; the collector does
  not assemble V1–V9 status, and `season evidence` is blocked by the missing
  results directory

