# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/43-lender-covenant-collateral-farmer.md` §3.1 and §4 require the agent to see covenant tests, thresholds, borrowing base and eligible collateral before a breach or denial, via `get_lender_status`, `buildObservation` and `lat.md/finance.md#Lender covenants and collateral`.

## Current state

**Works.** `get_lender_status` (`src/farmbench/tools/registry/finance.ts#get_lender_status:984-1104`) is now a state-derived readout: `computeNav`, `covenantInputsFromState`, `lenderFiledDocuments`, `borrowingBaseFromState`, `state.clock.day`, `openCovenantBreaches`, `covenantResults` and `creditRatingFromApplications` feed the response; caller overrides apply only under `whatIf` (`:1015-1048`) and are flagged (`:1093`). Seed-1 probe (no args): `whatIf:false`, `navCents:21134000`, `borrowingBaseCents:184800`, 7 per-test `covenants`, real `covenantInputs`, `packageComplete:true`. The eligible-collateral builder `src/farmbench/engine/lender.ts#eligibleCollateralFromState:130-155` includes inventory, prepaid expenses and owned-land equity (`:141-147`), and `borrowingBaseFromState` (`:158-160`) is used by the tool. `buildObservation.finance` publishes cash/debt/line/NAV (`src/farmbench/engine/observe.ts:1210-1220`).

**Broken/missing.** LC-15 still-open: no lender view in observation — `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:309-408`) has no covenant/review/rollover deadline, and `noticeEnablingTool` (`:1034-1048`) has no lender case. `min_current_ratio` observes `Infinity` at zero liabilities (`lender.ts:270-273`), which serializes as `null` once surfaced. Source-verified, runtime not re-probed for observation.

## Fix

Add lender deadlines (review close, day-275 rollover, day-306 check, cure-by) with `enablingTool: get_lender_status`/`file_lender_package` to `namedDeadlines`, and emit a finite sentinel for unbounded covenant observations.

## Verdict

Orientation is fixed at the tool layer — the agent now sees real tests and headroom — but observation still omits lender deadlines.
