# 3. Dry-run survival during Night

**Verdict: FAIL (source-verified)**

## Evidence

- `src/farmbench/tools/dry-run.ts:27-57` — `invokeDryRun` clones state and args and returns original state + preview.
- `src/farmbench/runner/dispatcher.ts:1030-1047` — dry_run accepted only for domains in `DRY_RUN_DOMAINS`.
- `dispatcher.ts:1064-1084` — Night gate has no dry_run exemption; dry-run-wrapped mutation tools are not `readOnly` (NG-01).

## What works

- The preview primitive itself is correct and side-effect free.

## What is broken or missing for an AI agent

- The dispatcher refuses the preview with `PHASE_NOT_ALLOWED` at Night, contradicting two design docs.

## Fix

- Apply NG-01.

