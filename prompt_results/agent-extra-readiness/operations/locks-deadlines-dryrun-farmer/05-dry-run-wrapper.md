# 05 — Dry-run wrapper

## Question
Does `withDryRun` guarantee no live-state mutation during a preview?

## Documented intent
`lat.md/tool-domains.md#Dry run`: previews run against cloned state and leave live state untouched.

## Source-verified trace
`src/farmbench/tools/dry-run.ts#withDryRun:60-68` routes `dry_run===true` to `invokeDryRun`; `#withDryRunEntries:71-78` wraps registry entries. `invokeToolCore` skips side-effectful post-processing (e.g. `resolveOwnerExposure`) on dry-run invocations. `invokeDryRun` returns the original `state` object (`:56`), so the dispatcher never commits a previewed state.

## Runtime probe
**runtime-probed:** `--seed 1`, `borrow_operating_line({amountCents:5000,dry_run:true})` → `{dryRun:true, stateChanged:true}` while `get_finance` state hash before/after was identical (`liveHashUnchanged: true`).

## Verdict
**WORKS.** Preview isolation is confirmed both in source and at runtime.

## Fix
None. (The stale "a dry run may mutate live state" suspicion is **now fixed / disproven**.)

**Evidence:** source-verified (`dry-run.ts#withDryRun`, `#invokeDryRun`, `dispatcher.ts`) + runtime-probed.
