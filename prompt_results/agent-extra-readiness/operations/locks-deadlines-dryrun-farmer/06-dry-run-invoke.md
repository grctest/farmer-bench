# 06 — Dry-run invoke

## Question
Does `invokeDryRun` return a faithful preview without side effects?

## Documented intent
Docs: `DryRunPreview` carries `previewDigest`, `previewChanges`, `stateChanged`.

## Source-verified trace
`dry-run.ts#invokeDryRun`:27-57 clones state/args (34-35), invokes the real handler on the clone (36), hashes preview state (37), computes changed top-level keys (38-46), returns `{state: originalState, code, data: preview}` (56).

## Runtime probe
Runtime-probed (`--seed 1`, `borrow_operating_line` 1000c dry_run): `code=OK`, `stateChanged=true`, `previewChanges=['finance','ledger']`, live state hash unchanged.

## Verdict
**WORKS** — faithful preview, no live write.

## Finding and fix
No defect.

**Fix:**
