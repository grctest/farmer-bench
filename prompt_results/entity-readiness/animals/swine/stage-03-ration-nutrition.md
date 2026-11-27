# Stage 3 — Ration and nutrition (the missing soy trap)

**Verdict: Mostly functional.** Four components, missing-soy penalty, colostrum and heat intake are live. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `SPECIES_RATIONS.swine.required = cattle-grain, soy-meal, fodder-roots, mineral-mix`; substitute silage | `src/farmbench/engine/livestock-ration.ts:84-88` | source-verified |
| Missing component cuts gain/health via `outputMultiplier` (0.75 substitute-only, 0.5 none) | `livestock-ration.ts:271-282` | source-verified |
| 2.5 kg feed, 0.85 kg/day gain, FCR 3 | `animals.json:103`; `livestock-growth.ts:75-86`; `livestock-health.ts:166-193` | source-verified |
| `COLOSTRUM_WINDOW_DAYS = 2` and colostrum evaluation | `src/farmbench/engine/livestock-nutrition.ts:26-28`, `:440-474` | source-verified |
| `feedHazardHealthFactor` (DON refusal) live at tick | `livestock-health.ts:149-163`; `livestock-tick.ts:1097` | source-verified |

## Full trace

- **Public tool / exact schema.** Ration/feed tools pass persisted fed SKUs to `evaluateRation`; caller cannot pass a ration-completeness label.
- **Registration / availability.** Provider-visible livestock nutrition tools.
- **Handler / engine mutation.** `evaluateRation('swine', fed)` → `missing`, `completeness`, `outputMultiplier`; tick consumes multiplier for gain/health; `feedConversionGainKg`/`feedConversionAtWeight` convert feed to weight.
- **Scheduler/Night caller.** `advanceHerdForTick` applies ration quality; `livestock-detail-tick.ts` handles per-head feed share and EPD growth.
- **Persisted state + invariants.** `feedLot`/`feedReserveKg`, `waterReserveL`, `avgWeightKg`, `conditionScore`; invariants bound non-negative reserves.
- **Observation / alert.** `herdRationStatus` (`livestock-ration.ts:1321-1352`) publishes completeness, feed/water days and gain/kg feed.
- **Ledger / NAV.** Feed lots debited at purchase, value consumed into herd reserves.
- **Exact source symbols.** `SPECIES_RATIONS` `livestock-ration.ts:57`; `evaluateRation` `:194`; `COLOSTRUM_WINDOW_DAYS` `livestock-nutrition.ts:28`; `feedHazardHealthFactor` `livestock-health.ts:149`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- "Grew corn, forgot soy": missing `soy-meal` leaves `complete:false`; `substituteOnly` false if no substitute → multiplier 0.5, so gain/health fall at settlement. Pass.
- Silage-only protein is not adequate: silage is a substitute that reduces output, not a protein replacement. Pass.
- Colostrum: window and litres are live (`COLOSTRUM_LITRES_PER_CALF=2`); the exact "7 kg wean" gate is `WEAN_MIN_AGE_DAYS.swine=21` with `WEAN_MIN_WEIGHT_SHARE=0.35` → 2.45 kg minimum, so 7 kg is the curve's wean weight, not the gate — SW-05 (Medium, figure drift).
