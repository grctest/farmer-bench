# 04 — Dry-run support

## Question
Does `toolAcceptsDryRun` gate which tools can be previewed?

## Documented intent
Docs: `lat.md/tool-domains.md#Dry run` — eleven domains; `observe` excluded; `rest_until_fit` refuses explicitly.

## Source-verified trace
`registry.ts#toolAcceptsDryRun`:225-228 returns true for any tool whose **domain** is in `DRY_RUN_DOMAINS` (210-222); wrapped by `withDryRunEntries` at :583-586. `dispatcher.ts`:1030 uses it to admit `dry_run`. `advance_one_day` (labor) is special-cased at :1230-1242 and `rest_until_fit` at :1352-1364.

## Runtime probe
Runtime-probed (`--seed 1`): `borrow_operating_line` (finance) accepted `dry_run:true` and returned a preview.

## Verdict
**PARTIAL (Medium):** gating is domain-wide, not per-tool safety. Every tool added to a dry-run domain becomes previewable by default; two unsafe tools are handled by hard-coded dispatcher exceptions rather than an allowlist.

## Finding and fix
Introduce a per-tool `dryRunnable` flag derived from an explicit safe-tool list; keep domain set only as a fast filter.

**Fix:** Medium
