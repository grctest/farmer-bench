# Sub-agent rules for implementing core_plans work packages

Applies to every implementation sub-agent in /workspace/farmer-bench.

## Environment
- bun is at `/workspace/.bun/bin/bun`. The container is unstable: run one test file at a time and keep partial work on disk.
- Workspace: /workspace/farmer-bench only. Never ask for permission or input; choose safe defaults.
- git needs `-c safe.directory=/workspace/farmer-bench` on every command.

## Checks
- Never run the full test suite or the full check chain.
- Targeted only: `/workspace/.bun/bin/bun test <one file>` and `/workspace/.bun/bin/bunx biome check <touched files>`.
- Source-only: no app runs, dispatcher probes or model providers.
- If a suite fails, verify whether it is pre-existing by stashing ONLY your files (patch backup first) and re-running; never report a pre-existing failure as yours or vice versa.

## Writes
- Do not modify catalogs, configuration or `lat.md/`.
- Do not commit.
- Never touch `src/farmbench/cli.ts`, `cli/commands/run.ts`, `src/_elysia/**`, `tests/unit/engine/household-upkeep-calibration.test.ts`, `tests/unit/tools/registry-inventory.test.ts` (another session owns them).
- Before editing a file: `git -c safe.directory=/workspace/farmer-bench status --short <file>`. If it is modified and you did not just change it, another session owns it - defer that part and report it.
- Only edit the files listed in your task. If a fix requires another file, report it as deferred instead.

## Report back
- Files changed, tests added, exact commands run, pass/fail counts.
- Pre-existing failures observed (with how you verified them).
- Deferred items and why.
