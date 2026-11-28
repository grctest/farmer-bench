# Stage 1 — Orientation (drought–pasture failure)

## Intent

`lat.md/events-markets.md`, `lat.md/land-water.md` and `lat.md/nutrient-herd-detail.md` intend that the agent sees the drought declaration, water demand, pasture state and feed/water cover days before mortality.

## Verified implementation

- `buildObservation` declares `droughtForageFactor` (`engine/observe.ts:930`) and `projectHerdBlocks` publishes `droughtForageFactor: droughtForageFactor(droughtActiveForState(state, clock))` (`observe-views.ts:2259-2261`). `source-verified`.
- Reserve cover is published as `coverDaysRemaining: forageCoverDays(state)` (`observe-views.ts:2276`) and via the herd-status path `reserveQualityReport` (`foundation.ts:264-273`). `source-verified`.
- Drought event flags are resolved in the herd tick (`livestock.ts:354-370`). `source-verified`.

## Verdict

**Partial.** `get_herd_status` (`tools/registry/foundation.ts:531-533`) still computes `droughtForageFactor` from `state.climate?.regime?.kind === 'drought'` **only**, so under a declared drought event with a neutral regime it reports `1` ("no drought") while `buildObservation` reports the withered factor. That is finding **F1** (MEDIUM) here (also listed in the sales-logistics cross-projection finding).

## Fix

Replace the regime-only check in `foundation.ts:531` with `droughtActiveForState(state, state.clock)`, matching `observe-views.ts:2260`.
