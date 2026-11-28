# Step 2 — Evidence check (claim → symbol/test)

| Claim | Evidence | Label |
|---|---|---|
| V10 conditional | `validity/gates.ts:190-236` builds nine `gate(...)` entries and spreads V10 only when `evidence.v10 !== undefined`; `validityReleaseReport` (`:250`) uses `results.every(...)` | source-verified |
| V10 doc matches code | `lat.md/design-decisions.md:57` — "always returns V1–V9 and appends V10 only when ranked-sample evidence is supplied … omitting `evidence.v10` removes the ranked-sample check rather than failing it" | source-verified |
| Scored persistence | `cli/commands/run.ts#persistScoredRun` writes snapshot, phase commit (`scored_run_completion`), score, manifest and archive; invoked only for `driver === 'scripted_farm_year'`; storage failure logged as `warn`, exit code unchanged | source-verified |
| Scored persistence documented | `lat.md/remediation-state.md:19` links `#persistScoredRun`; `:21` states "side-effect only — a storage failure cannot change the CLI exit status" | source-verified |
| Advisory event scoring | `engine/events.ts#scoreEventResponse` called only by `respond_to_incident`; score added to tool data, never folded into state or scoring | source-verified |
| Audit-folder inventory in graph | `lat.md/testing-readiness.md:5` cites `testing-readiness/README.md` + `testing_prompts/README.md`; `:9` cites `prompts/testing_prompts/README.md` + `prompt_results/testing-readiness/<test>/` | source-verified |
| `check` chain contents | `package.json#scripts.check` chains lint, file-size, function-size, types, arch, orphans, unused-exports, floating-promises, cycles, catalog, realities, checklist, security, methodology, api, api:barrels, release-check, reference:check, test | committed-artifact |
| Gate health | `lat.md/code-quality-improvements.md:33` states `bun run check` exits 1 at `file-size` on stale baselines and `cycles` independently exits 1 on a 71-module engine import cycle | committed-artifact |

Two claims that previously failed evidence now pass: **V10** and **scored-run persistence**. [source-verified]
