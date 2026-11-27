# Stage 2 — Command exposure

The release commands exist as bun scripts, but neither the farmbench CLI dispatcher nor the agent tool registry routes any publication command.

## Live callers of the release surface

- `scripts/release.ts#RELEASE_COMMANDS:28` — declared commands: `release-metadata`, `security`, `types`, `lint`, `architecture`, `catalog`, `golden`, `cli-help`, `smoke`. Its only readers are the loop at `scripts/release.ts:64` and the length check at `:73` (caller chain: `RELEASE_COMMANDS → runReleaseWorkflow:64 → main:134`).
- `scripts/release.ts#runReleaseWorkflow:44` — only called from its own `if (import.meta.main)` block at `:134`. No import from `src/`, from the CLI, or from a tool handler (verified by repo-wide symbol grep).
- `package.json:42` exposes `bun run release` → `scripts/release.ts`; `package.json:40` exposes `bun run validity:gates` → `scripts/validity-gates.ts`. Neither is in the `farmbench` CLI (`src/farmbench/cli.ts:81-215` routes catalog, run, report, leaderboard, season, human-baseline, smoke and models only).

Probe `R1`/`R2` invoked `runReleaseWorkflow` with an injected executor and observed exactly the 9 commands above, `dryRun: true`, `ok: true`, and **zero** commands matching publish/validity/dominance/season-report.

## Tool surface probe (seed 1)

Probe `P2`: `TOOL_REGISTRY` contains **403** tools. The only names matching `publish|release|validity|dominance|report|gates` are unrelated farming tools (`get_financial_report`, `get_soil_report`, `release_lien`, `report_crop_loss`, `release_beneficials`, `file_report`, `file_acreage_report`, `report_grid_outage`, `get_welfare_report`, `assign_report`, `report_task_blocker`). Calling `publish_season_report`, `release_season`, `validity_release_report` and `get_validity_report` through `invokeTool` on a seed-1 session returned `ok:false, code:UNKNOWN_TOOL` for all four.

## Works

- Release checks are real subprocess commands and `runReleaseWorkflow` executes them in order, short-circuiting on the first non-zero exit (`scripts/release.ts:64-69`).
- Every listed command is a legitimate repository check (types, lint, arch, catalog, golden, smoke).

## Broken / missing

- **No publish command exists.** `RELEASE_COMMANDS` has no validity gate step and no publication step; `writeReleaseJson` (`scripts/release.ts:100-131`) hardcodes `dryRun: true` at `:119` and writes `dist/release.json` only.
- **No CLI or tool route.** An agent playing through `invokeTool` cannot reach the release workflow or the gate evaluator. The "public tool surface" requirement in the prompt is unmet for publication.

## Fix

Register a `farmbench release publish` command in `src/farmbench/cli.ts` that calls `runSeasonCli`'s report writer *only after* `validityReleaseReport(evidence).publishable`, and add narrow agent tools `get_release_readiness` and `publish_season_report` to `src/farmbench/tools/registry/` (the latter must be gated by V1–V9 and re-check dominance ≥4). Add the gate step to `RELEASE_COMMANDS` before any publish step, and make `dryRun` an explicit option rather than a hardcoded `true`.
