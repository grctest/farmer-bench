# 02 — Evidence assembly

## Question

Does a `--seed 1` season produce the artifacts the gates consume, or are they supplied by hand?

## What a season produces

The seasonal and release collectors assemble only the deterministic sections:

- `collectAutomatedValidityEvidence` ([evidence.ts:471](/workspace/farmer-bench/src/farmbench/validity/evidence.ts:471)) fills V6 (`collectExploitSuiteEvidence`), V7 (`collectDominanceEvidence`), V9 (`capabilityEnforcementReport`) and V13 (`collectCoverageEvidence`).
- `collectSeasonEvidence` in the season command fills V3 (archives) and passes through V6/V7 ([season/cli.ts:299](/workspace/farmer-bench/src/farmbench/season/cli.ts:299)).
- `collectArchiveEvidence` reads `archive.json` and recomputes record presence ([evidence.ts](/workspace/farmer-bench/src/farmbench/validity/evidence.ts)).

Everything else is operator-supplied:

- V1 needs a sealed attempts manifest (`--attempts` → `fairnessAttemptsFromManifest`, [publish-gate.ts:532](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:532)).
- V4 golden coverage, V5 reference policy, V8 calibration report and V12 disclosure are supplied via `--evidence` / `--base` / `--calibration-evidence` ([publish-gate.ts:86](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:86), [scripts/validity-gates.ts:145](/workspace/farmer-bench/scripts/validity-gates.ts:145)).
- V10 needs `--board` or `--attempts` ([publish-gate.ts:101](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:101)).
- V11 nightly and V13 executed coverage need `--collect-harness` ([production-verifiers.ts:172](/workspace/farmer-bench/src/farmbench/validity/production-verifiers.ts:172)).

So a `--seed 1` season produces V2/V3/V6/V7/V13-static artifacts, not a complete evidence file.

## Fixed-seed 365-day evidence

- The committed reference artifact [docs/reference/scripted-year-baseline.json](/workspace/farmer-bench/docs/reference/scripted-year-baseline.json) records the determinant 365-day scripted year for seeds 1/2/3. Seed 1: opening NAV `35,110,638`, terminal NAV `12,064,668`, profit `-23,045,970` cents, final hash `362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`. `scripts/check-reference-year.ts` recomputes it (`runScriptedFarmYears(seed, years, 'dispatcher', undefined, { allFields: true })`).
- Live attempt: `bun /tmp/pubgate/probe-season-coarse.ts` (`runScriptedFarmYears('1', 1, 'dispatcher', undefined, { spatial: { cellM: 10 } })`) and `farmbench run --seed 1 --driver scripted_farm_year` did not complete within the audit wall-clock budget (SIGTERM at 240 s; the coarse-grid run was still running after ~35 min). This is itself an operational finding: an agent cannot assemble full-season evidence interactively.
- Bounded seed-1 dispatcher probe (`bun /tmp/pubgate/probe-surface.ts`): three accepted `end_phase` calls advanced the clock from day 1 ticks 0 to day 2 ticks 4 (four phases per day), and `navSnapshot(run).navCents` read `22053421` (holding basis). Clock/state mutation through the public tool surface is real.

## What is broken / missing

1. `farmbench season` assembles only V3/V6/V7 and never passes `attempts` to `createProductionVerifiers` ([season/cli.ts:317](/workspace/farmer-bench/src/farmbench/season/cli.ts:317)); `verifyFairness()` therefore returns `null`, so V1 can never pass on the season path.
2. `farmbench season` also omits `collectHarnessEvidence`, so `verifyNightly` and `verifyExecutedCoverage` return `null` (probed below), breaking V11 and V13 on the same path.
3. A full 365-day scripted year is too slow to finish in a normal agent turn, so the only practical evidence is the committed baseline and offline release scripts.

## Fixes

- In `season/cli.ts`, pass the season's sealed attempts to `createProductionVerifiers({ attempts: ... })` and enable `collectHarnessEvidence: true` (or document explicitly that `season` never publishes and must delegate to `farmbench publish`).
- Add a `--days`/`--quick` (smoke) cutoff to the scripted benchmark evidence path, or cache/reuse the committed reference artifact so agents are not blocked on a multi-minute 365-day run.
- Include `archiveDirectories` plus `archiveEvidence` in the same season artifact so V3 can be verified without manual `--archive-dir` wiring.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1 bounded dispatcher state; full-year run timed out)
- Outcome: partial — `--seed 1` produces state and archive artifacts but not a complete gate evidence file

