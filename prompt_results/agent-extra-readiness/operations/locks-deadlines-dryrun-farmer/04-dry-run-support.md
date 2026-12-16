# Stage 4 — Dry-run support

Question: does `toolAcceptsDryRun` gate which tools can be previewed?

## What works

- **source-verified** `tools/registry.ts#toolAcceptsDryRun` (:248-251) requires `findTool(name)` and
  membership of the tool's domain in `DRY_RUN_DOMAINS` (machinery, labor, markets, finance,
  leases, field_work, livestock, apiary, storage, operations, scheduler; registry.ts:232-244).
- **source-verified** the registry stamps `acceptsDryRun` on every wrapped entry
  (registry.ts:805,821-839), and `runner/tool-validation.ts:258` rejects `dry_run: true` for a
  tool without it, so a schema-conformant caller cannot preview an unsupported tool.
- **source-verified** `withDryRunEntries` wraps every registry entry (registry.ts:799), so the
  flag and the behavior come from one place.

## Gaps

- The allowlist is domain-coarse: every tool in an allowed domain is previewable, whether or not
  its handler is side-effect-free outside `state` (e.g. module-level caches or the mutable
  `gridWorld`/`rollupCache` objects in `ToolInvocationContext`, registry-types.ts:46-57).

## Fix

- Set `acceptsDryRun` from a per-tool property (default false) instead of the domain, and audit the
  handlers in each domain before enabling.
