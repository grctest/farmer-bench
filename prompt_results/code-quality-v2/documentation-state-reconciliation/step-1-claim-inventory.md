# Step 1 — Claim inventory (implemented / partial / planned)

Every behavioral and readiness claim extracted from `README.md` and the focus `lat.md/` docs, with a status assigned from source reading (not from other prose). Status is **source-verified** unless marked otherwise.

| # | Claim (doc / line) | Status | Basis |
|---|---|---|---|
| 1 | `farmbench run` defaults to a no-op run for one 365-day year (README:5) | Implemented | `cli/commands/run.ts:181-186` defaults `driver='noop_loop'`, `years=1`; dispatcher noop driver at :294-321. |
| 2 | `scripted_farm_year` runs a deterministic crop/layer script and reports a score (README:5) | Implemented | `run.ts:260-285` calls `runScriptedFarmYears` and `persistScoredRun` with `result.score`. |
| 3 | The no-op `run` command does not create a scored run archive (README:33) | Implemented | `run.ts:305-322` guards persistence with `driver === 'scripted_farm_year'`; noop takes no persistence branch. |
| 4 | `smoke` only checks CLI/phase-clock plumbing (README:5, `cli-commands.md:15`) | Implemented | `cli/commands/smoke.ts` seeds `'1'`, advances 4 phases, hashes; no farm state or score. |
| 5 | `farmbench run --driver ai` delegates one attempt to `farmbench season` (README:5, `cli-and-operations.md:13`) | Implemented | `run.ts:204-238` builds season args and calls `runSeasonCli`. |
| 6 | `bun run check` runs the full gate chain (README:48, `CONTRIBUTING.md:13`) | Implemented in config; **not runtime-probed** | `package.json#scripts.check` enumerates lint, file-size, function-size, types, arch, orphans, unused-exports, floating-promises, cycles, catalog, realities, checklist, security, methodology, api, api:barrels, release-check, reference:check, test. `bun` absent here. |
| 7 | Provider adapters are not integrated into a complete N×M evaluation (README:48) | Implemented (claim is a limitation) | `season/orchestration.ts` executes declared attempts; no N×M matrix driver found. |
| 8 | Reference year baseline profitability flags are recomputed, false claims fail closed (README:3) | Implemented | `scripts/check-reference-year.ts` + `docs/reference/scripted-year-baseline.json`; not executed here (`bun` absent). |
| 9 | Validity publication requires evidence; missing evidence fails closed (design-decisions.md:57) | Implemented for V1–V9; **partial** for V10 | `validity/gates.ts:188-236` emits V1–V9 always, V10 only when `evidence.v10` is supplied. |
| 10 | `evaluateValidityGates` returns a result per gate V1 through V10 (design-decisions.md:57) | **Stale** | Same source: V10 absent from the returned array when evidence missing. |
| 11 | `METHODOLOGY_CHECKS` are runnable invariants (design-decisions.md:57) | Implemented | `validity/methodology.ts:108` array of checks with callable `check()`; consumed by `scripts/methodology-check.ts`. |
| 12 | `orchestrateSeason` sorts attempts by runId, bounded parallelism, resume support (navigation.md:37) | Implemented | `season/orchestration.ts:177+` validates `maxParallel` and `daysPerAttempt`; runId ordering is in the implementation body. |
| 13 | CLI docs describe the complete run command surface (`cli-and-operations.md:11-15`) | **Partial** | `run.ts:76-140` `persistScoredRun` writes snapshot, score, manifest and archive for scripted runs; no `lat.md/` doc mentions it. |
| 14 | `lat.md/` is a focused snapshot of implemented state (AGENTS.md / `lat.md/lat.md:1-5`) | **Partial** | `lat.md/testing-readiness.md:5,9` treats audit output folders (`prompts/testing_prompts/README.md`, `prompt_results/testing-readiness/<test>/`) as documentation sources. |
| 15 | Every section has a ≤250-char leading paragraph (`lat.md/lat.md` contract) | Implemented | `lat check` exit 0. |
| 16 | `farmbench --help`, `catalog check`, `smoke`, `run` are reproducible at a fixed seed (README:37-46; prompt §3.6) | **Unverified here** | `bun` missing; no CLI probe executed. Source for the commands exists (cli.ts HELP + router). |

## Summary

Implemented: 1–8, 11, 12, 15 (10 claims). Partial: 9, 13, 14 (3). Stale: 10 (1). Unverified in this environment: 16 (1). No claim was marked "planned" because none of the audited prose explicitly labels a future design as shipped; the testing-readiness doc instead mixes audit artifacts into the snapshot, handled in finding D-04.
