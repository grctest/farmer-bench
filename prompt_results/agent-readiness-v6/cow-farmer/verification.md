# Verification record — cow farmer (current-source re-run)

## Parameters recorded
- **Seed:** 1–3 (published reference only). **Ruleset:** `standard`; `--livestock-detail cohort|individual` documented, not probed. **Opening scenario:** scripted crop-and-layer. **Horizon:** 365 days. No cattle-only driver run.
- **Dispatcher probe:** none (not authorized). Runtime marked **not re-probed**.

## Evidence classes
- **source-verified** — every finding and verified-working claim re-derived from current `src/`/`lat.md/` this re-run.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`, `README.md` NAVs.
- **runtime-probed** — none. **historical** — prior COW ids retained as leads only.

## Re-verification log
- COW-01 economics → no cattle-only driver/band; still open.
- COW-02 discovery → still resolved: canonical dairy reads named in profit-levers/livestock tool docs.
- COW-03 maturity split → **NOW FIXED**: `observe.ts#manureReadinessObservation:2612` builds unified block published at `:2875`.
- COW-04 NMP enforcement → `manure-management.ts:81` still `disabled`; disclosure present at `:213`/`:355`; still open (reframed).

## Not claimed
No runtime success, no dispatcher path proof, no persona profitability. Technical support for the cattle loop is source-proven; settlement success is not.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`; changed files `src/farmbench/engine/manure-management.ts`, `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/manure.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
