# lat.md backlink coverage — code-quality audit

> **ANALYSIS ONLY — READ-ONLY AUDIT.** This folder documents proposed changes only. No source file, test, config, `lat.md/` page, `README.md`, `CONTRIBUTING.md`, plan, deferred doc, or generated file was edited. Every "Fix" below is a proposal to be implemented by a later, explicit request.

This audit answers one question: is the FarmBench knowledge graph a trustworthy, two-way map from concepts to their narrowest source symbols? It follows all six steps of `code-quality-prompts/01-lat-md-backlink-coverage.md` and records source-verified evidence with real file paths, line numbers, and command output.

## Documents

| Document | Covers |
|---|---|
| [step-1-inventory.md](step-1-inventory.md) | Exported-symbol inventory, `@lat:` backlink counts, anchor verification |
| [step-2-section-coverage.md](step-2-section-coverage.md) | Undocumented symbols → existing `lat.md/` sections that already describe them |
| [step-3-link-specificity.md](step-3-link-specificity.md) | Whole-file links that should be narrow `src/path.ts#symbol` links |
| [step-4-leading-paragraphs.md](step-4-leading-paragraphs.md) | One-sentence ≤250-character section overviews |
| [step-5-navigation.md](step-5-navigation.md) | Task-to-module reachability from `lat.md/navigation.md` |
| [step-6-validation.md](step-6-validation.md) | `lat check` and `bun run check` output, error classification |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol-level **proposed** fixes |

## Method

1. Read the non-test design docs (`lat.md/lat.md`, `navigation.md`, `architecture.md`, `public-api.md`, `api-barrels.md`, `testing.md`, and the remaining domain docs), plus root `README.md` and `CONTRIBUTING.md`. Per the spec, `plans/`, `deferred/`, `lat.md/tests/**`, and `lat.md/.cache/**` were not read for design guidance.
2. Inventoried exported symbols and `@lat:` comments across `src/farmbench/`.
3. Programmatically extracted every `[[src/...]]` wiki link from non-test `lat.md` docs (2,397 links) and cross-checked fragments against the real exported symbols.
4. Verified the section-4 anchors and the broken links against source definitions.
5. Ran `lat check` (direct binary, to capture full output) and the aggregate `bun run check` (local Bun binary) as read-only evidence commands. No fix was applied to make either pass.

## Headline results

- `lat check`: **FAIL** — 14 errors (6 broken source-symbol links, 1 dangling repository-path link, 5 dangling test-spec backlinks, 2 overlong leading paragraphs).
- `bun run check`: **FAIL** at its first step (`lint`) — 42 errors, 295 warnings, 1 info across 1,183 files; downstream gates never ran. This is a pre-existing baseline unrelated to backlinks.
- 24 source modules have **zero `@lat:` backlinks** while `lat.md/` prose links into ~89 of their symbols. `lat refs` on one such symbol returns "No references found", demonstrating a one-way graph.
- 4 named run-lifecycle anchors are linked from prose but have no own backlink; their nearby `@lat:` comments belong to a neighbouring symbol.
- 21 exported symbols are named as bare code spans in prose with neither a `#symbol` wiki link nor a source `@lat:` backlink.

## Scope notes

- Per the spec's guardrail, references to non-project audit-folder paths found in source docs are described but not reproduced verbatim here; the full text is reproducible with `lat check`.
- `lat.md/tests/**` and `tests/**` defects found by `lat check` are recorded as findings with proposed fixes, but are explicitly marked out of scope for implementation under this prompt's guardrails.
- Running `lat check` updates `lat.md/.cache/**` (generated tool cache). This is a side effect of the authorized read-only validation command, not an intentional file edit.
- `git status` requires `safe.directory`; a per-command `-c safe.directory=/workspace/farmer-bench` flag was used for read-only inspection. No git configuration was changed.
