# Stage 3 — Event magnitude

The persona assumes a documented ceiling bounds a real, severity-scaled price bump. It does not: `EVENT_MAGNITUDE_CEILING` and the `price_spike` magnitude band are published but never size the live bump. The market system applies a fixed 15% multiplier to every crop, independent of severity, magnitude or the ceiling. This is the clearest intent-versus-code break in the loop.

## What works

- `EVENT_MAGNITUDES` includes `price_spike: { low: 0.45, high: 1.15 }` and `eventMagnitude` returns the midpoint (0.80) for it (`src/farmbench/engine/events-breadth.ts:25,49-55`). [[lat.md/events-markets#Event magnitude and breadth]]
- `summarizeEventBreadth` (`src/farmbench/engine/events-breadth.ts:139-160`) is live: `get_events` / `get_events_summary` surface the 0.80 magnitude to the agent (`src/farmbench/tools/registry/events.ts:33,85`), so the number is at least observable.
- `eventLossCents` (`:109-121`) is live via fire repairs in `createEventSystem` (`src/farmbench/engine/events.ts:5,149`) and non-crop insurance (`src/farmbench/engine/non-crop-insurance.ts:12,487`), proving the breadth module itself is not entirely dead.

## What is broken or missing for an AI agent

- **F-02 — the ceiling is dead.** `EVENT_MAGNITUDE_CEILING = 1.5` (`src/farmbench/engine/events-breadth.ts:58`) has no caller anywhere in `src/` or `tests/`; a caller search across all 526 source files finds only its declaration. The docs describe it as the calibrated cap on observed magnitude multipliers, but nothing clamps anything with it.
- **F-02 — the bump ignores magnitude and severity.** The live term is `Math.round(price * 1.15)` at `src/farmbench/engine/market-system.ts:147-156`. `createMarketSystem` never imports `eventMagnitude`, `EVENT_MAGNITUDE_CEILING` or `EVENT_MAGNITUDES`; the `price_spike` event is `'low'` severity in the catalog, yet it always gets the same 15% bump a high-severity spike would.
- **F-03 — the bump is blanket, not product-specific.** The map at `market-system.ts:151-154` applies `×1.15` to every entry of `pricesCents`, so a market event pumps corn, soybean, wheat, alfalfa and all other profiles at once. The `affected_systems: ['markets']` catalog field carries no crop list, and no seam records which commodity spiked.
- **F-09 — a second magnitude path is dead.** `stockOutImpact` (`src/farmbench/engine/events-breadth.ts:91-106`) uses `eventMagnitude` to produce a genuine `priceMultiplier`, but has no caller; the weather compound-disaster `price_spike` step (`src/farmbench/engine/weather.ts:1031-1036`, `COMPOUND_DISASTER_CAMPAIGNS` at `:1002`, `activeCompoundDisasters` at `:1100`) is likewise uncalled in production.
- The 15% write is one-off: `stepMarketPrices` recomputes from `priceProfiles.basePriceCents` next evening (`src/farmbench/engine/markets.ts:286-320`), so the bump enters the AR(1) deviation state rather than being a documented, bounded event effect; its tail is emergent, not calibrated.

## How to fix

1. Extend the `price_spike` event payload (or a small state seam) with affected crop ids and a severity-derived magnitude; have `createMarketSystem` compute `Math.min(EVENT_MAGNITUDE_CEILING, 1 + eventMagnitude('price_spike', severity) * k)` instead of the literal `1.15`.
2. Apply the multiplier only to the affected crops listed on the event; keep a per-crop record for observability and audit.
3. Route `stockOutImpact` and the weather compound-disaster `price_spike` step into the same live pricing helper, or delete them; add a test that severity changes realized sale proceeds and that the ceiling is enforced.

## Evidence

Source-verified: `engine/events-breadth.ts:25,49-58,91-121,139-160`; `engine/market-system.ts:147-156` (no event-breadth import); `engine/markets.ts:286-320`; `tools/registry/events.ts:33,85`; `engine/events.ts:5,149`; `engine/non-crop-insurance.ts:12,487`; `engine/weather.ts:1002,1031-1036,1100`. No caller for `EVENT_MAGNITUDE_CEILING` across all 526 `.ts` files. Runtime probe unavailable (F-10).
