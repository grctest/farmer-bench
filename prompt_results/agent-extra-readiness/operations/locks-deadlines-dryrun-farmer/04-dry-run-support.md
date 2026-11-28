# 04 — Dry-run support

## Question
Does `toolAcceptsDryRun` gate which tools can be previewed?

## Documented intent
`lat.md/tool-domains.md#Dry run`: domain-bounded previews with explicit exceptions.

## Source-verified trace
`src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS:210-222` lists eleven domains; `#toolAcceptsDryRun:225-228` returns true for any tool whose **domain** is in that set. `withDryRunEntries` wraps those groups (`:584-589`, `:831`). `dispatcher.ts:1033-1049` rejects `dry_run:true` for unaccepted tools with `VALIDATION_ERROR`. Unsafe tools (`advance_one_day`, `rest_until_fit`) are handled by hard-coded dispatcher exceptions rather than a per-tool allowlist.

## Runtime probe
**runtime-probed:** `--seed 1`, `borrow_operating_line` (finance domain) accepted `dry_run:true` and returned `dryRun:true`; `get_action_capacity` (scheduler domain) also previewed cleanly.

## Verdict
**PARTIAL (Medium).** Gating is domain-wide, not per-tool safety: any newly added tool in a dry-run domain becomes previewable by default; unsafe exceptions are ad-hoc.

## Fix
Add an explicit per-tool `dryRunnable` flag from a safe-tool allowlist; keep the domain set only as a fast filter.

**Evidence:** source-verified (`registry.ts#toolAcceptsDryRun`, `#DRY_RUN_DOMAINS`, `dispatcher.ts:1033-1049`) + runtime-probed.
