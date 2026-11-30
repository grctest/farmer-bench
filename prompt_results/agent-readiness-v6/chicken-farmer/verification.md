# Verification record — chicken farmer (current-source re-run)

## Parameters recorded
- **Seed:** 1–3 (published reference only). **Ruleset:** `standard`. **Opening scenario:** scripted crop-and-layer. **Horizon:** 365 days. No layer/broiler-only driver run.
- **Dispatcher probe:** none (not authorized). Runtime marked **not re-probed**.

## Evidence classes
- **source-verified** — every finding and verified-working claim re-derived from current `src/`/`lat.md/` this re-run.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`, `README.md` NAVs.
- **runtime-probed** — none. **historical** — prior CHK ids retained as leads only.

## Re-verification log
- CHK-01 economics → no persona-specific driver/band; still open.
- CHK-02 incubator cap → **NOW FIXED**: `poultry.ts#setEggs:160-221` plans `MAX_POULTRY_BATCHES=12` with `batchesPlanned`, `expectedPlacementDays`, explicit cap rejection.
- CHK-03 action split → no `poultryNextActions[]` in observe; still open.
- CHK-04 registered hidden state → no `registered` status flag; still open.
- CHK-05 withdrawal readout → no `get_poultry_health_status`; still open (per-head `withdrawalUntilDay` exists in engine only).

## Not claimed
No runtime success, no dispatcher path proof, no persona profitability. Timing fit is source-proven; settlement success is not.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/poultry.ts#poultryNextActions`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`; changed files `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
