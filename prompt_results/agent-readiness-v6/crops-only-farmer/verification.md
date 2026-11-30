# Verification record — crops-only farmer (current-source re-run)

## Parameters recorded
- **Seed:** 1–3 (published reference only). **Ruleset:** `standard` (zone slicing requires opt-in `realism_v1`). **Opening scenario:** scripted crop-and-layer. **Horizon:** 365 days. No crops-only driver run.
- **Dispatcher probe:** none (not authorized). Runtime marked **not re-probed**.

## Evidence classes
- **source-verified** — every finding and verified-working claim re-derived from current `src/`/`lat.md/` this re-run.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`, `README.md` NAVs.
- **runtime-probed** — none. **historical** — prior CRO ids retained as leads only.

## Re-verification log
- CRO-01 economics → no crops-only driver/band; still open.
- CRO-02 haul helper → `scheduleHaulBooking:598` still helper-only; rejection reason now names `scheduleHaul` (partial improvement); `receivableDueDay` absent; still open.
- CRO-03 zone capability → no `zoneCapable`/ruleset in field status; `strict` at `observe.ts:386` is spray-label only; still open.
- CRO-04 opportunity slice → **resolved** (prior wave, re-confirmed at `observe.ts:633`).
- CRO-05 soil latency → no `resultDueDay`; still open.

## Not claimed
No runtime success, no dispatcher path proof, no persona profitability. Work-order and settlement loops are source-proven; settlement success is not.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`; changed files `src/farmbench/engine/drying.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
