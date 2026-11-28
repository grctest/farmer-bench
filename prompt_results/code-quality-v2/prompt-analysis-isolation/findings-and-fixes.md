# Findings and fixes — prompt-analysis isolation (current source)

Severity-ranked. Every fix is a prose proposal; no repository file was changed. Evidence: **[SRC]** source-verified, **[RT]** runtime-probed, **[ART]** committed-artifact.

## Previously reported — now resolved
### RESOLVED (was F1, Medium): file-length gate missed `prompt_results/`
`scripts/check-file-length.ts:24` now includes `'prompt_results/'` in `AUDIT_OUTPUT_PREFIXES`. Current `file-size` output contains no audit-artifact violation; the gate now fails only on four over-baseline source files. [SRC] + [RT] + [ART] No fix remains; do not raise `MAX_LINES`.

## Current findings

### F1 — Medium **[SRC]** Runtime source comment names an audit folder
**Location**: `src/farmbench/runner/lifecycle-drivers-environmental.ts:1462`, `FLOWER_SALES_LENSES` doc block.
`Sync: ids must match the numeric prefixes in sales-prompts/59-65.` couples a shipped counterfactual-lens constant to a prompt folder. The ids themselves are value-bearing and must not change.
**Fix**: reword only the comment to `Sync: lens ids are the published counterfactual ids; keep them stable across releases.` No code/value/hash change; verify with `bun run types` and `bun test tests/unit/wire-canonical-helpers.test.ts` (8/8 pass [RT]). `zz-todo-v3-contracts.test.ts` currently reports 37 pass / 1 unrelated CLI-leaderboard fail at `:793` [RT].

### F2 — Medium **[SRC]** Knowledge graph embeds concrete prompt/output folder paths
**Locations**: `lat.md/agent-readiness.md:57,59,63,65,121`; `lat.md/flowers.md:55`; `lat.md/testing-readiness.md:5,9`.
The concepts (agent readiness, provider-free audits, lens ids) are legitimate; the literal folder paths are not. `agent-readiness.md:121` points at `agent-readiness/crops-only-farmer/findings-and-fixes.md` as the owner of a durable claim.
**Fix**: reword folder paths to capability wording, move the durable claim into the lat section, preserve live `[[src/...#symbol]]` links, then re-run `node_modules/.bin/lat check` (currently green [RT]).

### F3 — Info **[SRC]** Residual literal-prefix list in the gate
**Location**: `scripts/check-file-length.ts:23-32`. Legacy folder names remain alongside the working `prompt_results/` exclusion. No functional gap; propose a single operator-configured output root as robustness cleanup. Do not touch the baseline file.

### F4 — Info **[SRC]** `scenario` is not audit coupling
`core/rng.ts` streams, `engine/scenario.ts`, opening scenarios, catalog schemas and the manifest use `scenario` as domain vocabulary. No fix.

### F5 — Info **[RT]** Validation blockers outside scope
`api:check` (stale manifest), `file-size` (four grown source files), `arch`/`orphans` (`engine/livestock/call-vet.ts`), `unused-exports` (3 new), `cycles`, `reference:check` (seed-2 profit drift) and golden `catalogHash` drift all fail on the current tree. None were caused by this analysis and none were "fixed" by editing the tree.

## Verification posture
- Zero audit-folder references in production paths: **not asserted** — one source comment remains (F1) plus three gate strings (F3).
- No source, test, config, `lat.md/`, README, golden, or audit folder outside this output folder was edited.
