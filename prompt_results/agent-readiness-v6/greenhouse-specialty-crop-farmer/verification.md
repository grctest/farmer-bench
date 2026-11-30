# Verification record — greenhouse specialty crop farmer (current-source re-run)

## Parameters recorded
- **Seed:** 1–3 (published reference only). **Ruleset:** `standard`. **Opening scenario:** scripted crop-and-layer. **Horizon:** 365 days. No protected-cultivation driver run.
- **Dispatcher probe:** none (not authorized). Runtime marked **not re-probed**.

## Evidence classes
- **source-verified** — every finding and verified-working claim re-derived from current `src/`/`lat.md/` this re-run.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`, `README.md` NAVs.
- **runtime-probed** — none. **historical** — prior GRH ids retained as leads only.

## Re-verification log
- GRH-01 economics → no protected-cultivation driver/payback band; still open.
- GRH-02 Night owner → `advanceProtectedNight` at `automation.ts:636`; `advanceGreenhouseNight` at `labor-system.ts:698`; capability live, citation stale; still open (Low, drift).
- GRH-03 sticky advisory → `diseaseFactor` projected at `observe-views.ts:1941-1951`; sticky rows unlabeled (`advisory` at `:1346` is bin dust risk); still open (partial).
- GRH-04 postharvest → no `pendingRawLb`/`confirmLotId` in `postharvest.ts:398` status; still open.
- GRH-05 transplant expiry → `transplantAlerts` at `greenhouse.ts:227`; no `expiryDay`/`cellsRemaining`/`compatibleCrops` in field status; still open (partial).

## Not claimed
No runtime success, no dispatcher path proof, no persona profitability. Climate/structure/transplant/postharvest mechanics are source-proven; settlement success is not.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`; changed files `src/farmbench/engine/postharvest.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/tools/registry-work-order-planting.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
