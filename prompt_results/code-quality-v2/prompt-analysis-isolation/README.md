# Prompt-analysis isolation — re-run audit (current source)

Re-run verdict: **PARTIAL — 2 current findings, 1 previously reported item fixed.** The production/runtime code is almost clean: exactly one source comment still names an audit folder. The remaining references are confined to the knowledge graph and the file-length gate's legacy prefix list.

## Evidence legend
Evidence labels used throughout this folder:
- **[SRC]** source-verified — direct read of current `src/`, `scripts/`, `tests/`, `lat.md/`, or root docs.
- **[RT]** runtime-probed — read-only command (`bun`/`lat`/`bun test`/grep) executed against the current tree.
- **[ART]** committed-artifact — value read from a checked-in file such as `api-manifest.json`, `tests/golden/*.json`, or `scripts/file-size-baseline.json`.
No repository file was modified; every fix below is a prose proposal only.


## Previously reported, now resolved
| Prior finding | Current status | Evidence |
|---|---|---|
| F1 (Medium): `scripts/check-file-length.ts` enumerated audit folder names but omitted the real `prompt_results/` output root, so audit artifacts triggered `file-size` | **RESOLVED** — `AUDIT_OUTPUT_PREFIXES` now contains `'prompt_results/'` at `scripts/check-file-length.ts:24`; current `file-size` output contains zero `prompt_results/` violations | [SRC] + [RT] (`file-size` now fails only on four over-baseline *source* files) |

## Current findings (severity-ranked)
1. **Medium** — `src/farmbench/runner/lifecycle-drivers-environmental.ts:1462` names `sales-prompts/59-65` in a runtime lens-id comment. [SRC]
2. **Medium** — `lat.md/agent-readiness.md:57,59,63,65,121`, `lat.md/flowers.md:55`, `lat.md/testing-readiness.md:5,9` embed concrete prompt/result folder paths where capability wording belongs. [SRC]
3. **Info** — `scenario` remains legitimate domain vocabulary, not audit coupling; no change proposed. [SRC]
4. **Info** — the "zero audit-folder references in production paths" evidence condition is **not met**: the final grep still returns the one source comment (plus three legacy gate prefixes, which are not runtime code). [RT]

## Document index
- `step-1-search.md` — exhaustive grep results across code, scripts, tests, docs.
- `step-2-classification.md` — legitimate concept vs. concrete audit-artifact reference.
- `step-3-remove-coupling.md` — proposed removal of the source comment and gate prefixes.
- `step-4-keep-behavior.md` — why rewordings are value-, code- and hash-neutral.
- `step-5-build-artifacts.md` — manifest/docs/build-surface check.
- `step-6-validation.md` — `bun run check` component results, `lat check`, final grep.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes.
