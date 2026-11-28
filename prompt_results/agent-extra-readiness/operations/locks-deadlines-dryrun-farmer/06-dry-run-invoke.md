# 06 — Dry-run invoke

## Question
Does `invokeDryRun` return a faithful preview without side effects?

## Documented intent
`lat.md/tool-domains.md#Dry run`: `DryRunPreview` reports `previewDigest`, `previewChanges`, `stateChanged`.

## Source-verified trace
`src/farmbench/tools/dry-run.ts#invokeDryRun:27-57` clones state and args with `structuredClone` (`:34-35`), invokes the real handler on the clone (`:36`), hashes the preview state (`:37`), computes top-level keys that differ (`:38-46`), and returns `{state: originalState, code, data: preview}` (`:56`). A dry-run invocation therefore exercises the real tool logic, not a stub.

## Runtime probe
**runtime-probed:** `--seed 1`, `borrow_operating_line({amountCents:5000,dry_run:true})` → `code:OK`, `stateChanged:true`; live state hash unchanged. `get_action_capacity({dry_run:true})` → `stateChanged:false`, hash unchanged.

## Verdict
**WORKS.** Faithful preview, no live write.

## Fix
None.

**Evidence:** source-verified (`dry-run.ts#invokeDryRun:27-57`) + runtime-probed.
