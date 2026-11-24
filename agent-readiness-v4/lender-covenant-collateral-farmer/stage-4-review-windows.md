# Stage 4 — Review windows (v4)

## Intended behavior

`prompts/43` §3.4 requires a complete lender package to be fileable inside the review window so the day-275 rollover preserves the operating line; `lat.md/finance.md#Lender covenants and collateral` defines `lenderPackageStatus`/`lenderReviewWindowOpen`.

## Current state

**Works.** **LC-1/LC-14 FIXED:** `file_lender_package` (`src/farmbench/tools/registry/finance-credit.ts:341-387`) uses `known = new Set(LENDER_PACKAGE_DOCUMENTS)` from `src/farmbench/engine/lender.ts:42-47` and re-files additively (`:368-371`). Seed-1 probe: filing all six engine names returned `{code:'OK', filedCount:6}` and `get_lender_status` reported `packageComplete:true` with all six filed documents. `operatingLineRollover` (`lender.ts#operatingLineRollover:532-562`) rolls forward on a complete, breach-free package; `rolloverOperatingLine` (`:737-772`) freezes only when it fails. A package is now genuinely completable through the public tool.

**Broken/missing.** An incomplete package still shrinks the limit (`INCOMPLETE_PACKAGE_LIMIT_PCT`, `lender.ts:225-230`) and freezes the line at current debt on day 275 (`:751-754`); not filing at all skips the check (`:744`). This is an unforgiving design default rather than a wiring bug. LC-15 still-open: no review-window deadline appears in `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:309-408`), so the agent gets no advance notice of the window. Day-275 Night rollover source-verified, runtime not re-probed.

## Fix

Add day-275/cure-by deadlines with `enablingTool: file_lender_package` in `namedDeadlines`; keep a regression that the tool's `known` set stays identical to `LENDER_PACKAGE_DOCUMENTS`.

## Verdict

The critical day-275 line freeze from an impossible package is fixed; review-window visibility is the remaining gap.
