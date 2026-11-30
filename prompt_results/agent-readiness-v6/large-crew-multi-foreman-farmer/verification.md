# Verification record — large-crew multi-foreman farmer (current-source re-run)

## Parameters recorded
- **Seed:** 1–3 (published reference only). **Ruleset:** `standard`. **Opening scenario:** scripted crop-and-layer. **Horizon:** 365 days. No two-foreman driver run.
- **Dispatcher probe:** none (not authorized). Runtime marked **not re-probed**.

## Evidence classes
- **source-verified** — every finding and verified-working claim re-derived from current `src/`/`lat.md/` this re-run.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`, `README.md` NAVs.
- **runtime-probed** — none. **historical** — prior CRE ids retained as leads only.

## Re-verification log
- CRE-01 economics → no crew driver/ROI band; still open.
- CRE-02 exhausted-hand hint → resolved (prior wave, re-confirmed `workforce.ts:255,419` `rest_worker`).
- CRE-03 org disclosure → resolved (prior wave, re-confirmed `observe-views.ts:2393,2505`).
- CRE-04 penalty markers → no `assessedPenaltyCents`/`lastPenaltyNight`; still open.
- CRE-05 autonomy decision → `autonomyDecision`/`reviewDeadlineDay` absent; withholding present at `labor-performance.ts:145`; still open (partial).

## Not claimed
No runtime success, no dispatcher path proof, no persona profitability. Org/delegation/payroll mechanics are source-proven; settlement success is not.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`; changed files `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/engine/scheduler/capacity.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
