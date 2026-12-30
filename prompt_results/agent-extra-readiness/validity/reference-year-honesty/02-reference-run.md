# 02 — Reference run: can a committed seed regenerate the artifact?

`scripts/reference-year.ts` is a script (run via `bun run reference:year`), not a public tool. It must build a readable artifact containing every field listed in 01.

## Source trace (`source-verified`)

- `scripts/reference-year.ts` calls `computeReferenceAttempts()` (`scripts/reference-year-common.ts:33`), which iterates `REFERENCE_SEEDS = ['1','2','3']` and calls `runScriptedFarmYears(seed, years, 'dispatcher', undefined, { allFields: true })`.
- `runScriptedFarmYears` (`src/farmbench/runner/scripted.ts:478`) drives the real tool dispatcher (`invokeTool`, `src/farmbench/runner/dispatcher.ts`) over a 365-day year, then reads `scoreFarmRun` and `probeStateHash` to produce `finalHash`, `outcome`, `openingNavCents`, `terminalNavCents`, `profitCents`, `profitable` and `harvestedCropLots`.
- The script also runs all 13 mechanic scenarios and all 120 lens counterfactuals (`runAllLensCounterfactuals`), resolves `ruleset`/`difficulty` from `resolveRunConfig`, seals the whole document with `canonicalHash` (`artifactHash`), and writes `docs/reference/scripted-year-baseline.json` (`REFERENCE_OUTPUT`, `scripts/reference-year-common.ts:19`).

## Runtime probe

`probes/probe-recompute.seed1.ts` independently re-runs `runScriptedFarmYears('1', 1, 'dispatcher', undefined, { allFields: true })` and diffs the committed seed-1 attempt field by field. Its output is in `probes/probe-recompute.seed1.out` (see 04 for the comparison table).

`probes/probe-orientation.seed1.ts` confirms the committed artifact is readable and contains all required fields.

## What works

- The script path exists, is wired into `package.json` (`reference:year`, `reference:check`, `reference:check:quick`) and produces a JSON artifact with every recompute field.
- The artifact is regeneratable from a committed seed through the public dispatcher, with no live model provider.

## What is weak

- The **committed** artifact has no `artifactHash`, even though `scripts/reference-year.ts` now always writes one. The parser accepts an absent seal (comment in `parseReferenceArtifact`, `scripts/reference-year-common.ts:136`), so the checked-in artifact is not tamper-evident until regenerated. **F4**.
- The committed `ruleset` is `"standard"`, while `scripts/reference-year.ts` now writes `resolvedRunConfig.rulesetId`. `parseReferenceArtifact` documents this as an accepted stale value and the drift check never compares `ruleset` or `difficulty`. **F4**.
- Regeneration is expensive: a single 365-day dispatcher year on the 1 m grid takes minutes; the full check runs 3 seeds + 13 scenarios + 120 lens pairs. This is a usability constraint on the audit loop, not a correctness bug.

