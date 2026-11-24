# Stage 2 — Covenant tests (v4)

## Intended behavior

`prompts/43` §3.2 and `lat.md/finance.md#Lender covenants and collateral` / `lat.md/finance-night.md#Lending and covenants` require the seven published tests (`LENDER_COVENANTS`, `COVENANT_THRESHOLDS`) to be evaluated with real remedies on breach.

## Current state

**Works.** `covenantResults` (`src/farmbench/engine/lender.ts#covenantResults:267-305`) evaluates all seven tests; `get_lender_status` now returns them with observed/threshold/breached fields (`src/farmbench/tools/registry/finance.ts:1002-1003,1083-1084`; probe: 7 results). Night wiring in `src/farmbench/engine/finance/lending-night.ts:99-107` calls `checkLenderCovenants`, `rolloverOperatingLine` and `applyOverdraftDistress`. On breach `checkLenderCovenants` posts a balanced waiver fee, records `covenant_breach_open`, `lender_cure_by` and `covenant_waiver`, accumulates `lender_spread_step_up_pts` and emits `COVENANT_WAIVER` (`lender.ts:638-693`); past day 306 an uncured breach writes `covenant_default` and can set `defaultedLoanId` (`:695-724`). **LC-11 FIXED:** `lending-night.ts:61-69` now reads `lender_spread_step_up_pts` and adds it to the line rate, so a breach raises ongoing interest (previously a dead seam).

**Broken/missing.** LC-15b still-open: `COVENANT_WAIVER`/`COVENANT_DEFAULT` notices have no enabling tool (`src/farmbench/engine/observe-alerts.ts#noticeEnablingTool:1034-1048`); the agent learns of a breach only retrospectively. Source-verified, runtime not re-probed for the day-306 window.

## Fix

Map `COVENANT_WAIVER`/`COVENANT_DEFAULT` → `get_lender_status` and `OPERATING_LINE_FROZEN` → `file_lender_package` in `noticeEnablingTool`, and keep the step-up regression.

## Verdict

Covenant evaluation and remedies are live and now priced; only notice discoverability remains open.
