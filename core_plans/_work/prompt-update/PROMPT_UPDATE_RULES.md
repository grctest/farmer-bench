# Prompt update rules (batch refresh of `prompts/`)

You are refreshing FarmBench audit prompt files against the **current** source tree.
The engine has changed heavily since the prompts were written, so symbol names,
file paths, tool names and "current implementation" claims may be stale.

## Your assignment
- Read your chunk in `core_plans/_work/prompt-update/chunks.json` (look up by chunk id).
- Process every listed file in order. For each: verify, then edit minimally (or leave it).
- Append one line per file to your own log file `core_plans/_work/prompt-update/log-<CHUNK-ID>.md`:
  `- <path> | changed|verified|skipped | <one-line summary>`

## Per file
1. Read the prompt fully.
2. Inventory its concrete claims: `lat.md/...` paths, `src/farmbench/...` paths, `file.ts#symbol` references, tool names, "is absent / has no caller / still open" claims, and the `## Current implementation notes (post-remediation)` block.
3. Verify each against the current tree (grep/read; the `lat` CLI is not installed here):
   - path exists (`ls`), symbol exists (`grep -n "SYMBOL" <file>`), tool is registered (`grep -rn "name: 'tool_name'" src/farmbench/tools`),
   - numeric/premise claims: read the cited code and judge.
   - The matching audit result (same relative path under `prompt_results/`, e.g. `prompt_results/<family>/<slug>/findings-and-fixes.md`) is a LEAD only: its "premise corrections", "stale claims marked resolved" and "line-ref drift" notes tell you where to look. Current source wins; our recent fixes may have closed items the audit still lists as open.
4. Edit ONLY stale facts:
   - Fix moved/renamed/missing paths and symbols to current ones.
   - Rewrite the `## Current implementation notes (post-remediation)` block to describe the current state: new/renamed symbols, relevant changed files, items now resolved (drop them from "remaining caveats"), and the real remaining high-priority caveats. Keep the existing 4-6 bullet shape and keep the matching-audit line.
   - Remove "X is absent" when X now exists; add a newly relevant file/symbol only when it is clearly central to the prompt's lens.
   - If a focus doc named in the reading list no longer exists, replace it with the current equivalent doc name (or add "(absent from this checkout)").
5. NEVER change: the title, the prompt's intent/scope, the numbered section structure, the persona, guardrails, checklists, deliverable paths, or severity language. No wholesale rewrites, no invented findings, no new audits.
6. If nothing is stale, leave the file byte-identical and log `verified`.

## Constraints
- Workspace `/workspace/farmer-bench` only. Never ask for permission or input.
- git needs `-c safe.directory=/workspace/farmer-bench`.
- Before editing: `git -c safe.directory=/workspace/farmer-bench status --short <file>`; if modified and not by you, skip and log `skipped (contended)`. Never touch `src/farmbench/cli.ts`, `cli/commands/run.ts`, `src/_elysia/**`, or the two excluded prompt files.
- No full test suite or check chain. No app/probe/provider runs. You may run `/workspace/.bun/bin/bunx biome check` only on files you change if the prompts folder is linted (usually it is not - skip if unsure).
- Do not modify source, tests, catalogs, configuration or `lat.md/`. Do not commit.
- Keep each edit small: prompt files are specs, not changelogs.

## Report
Counts of changed / verified / skipped, the log path, and the most notable stale references you fixed (max 10 lines).
