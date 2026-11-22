# Stage 5 — Heat damage

The persona expects over-drying at high dryer temperature to stress-crack grain and dock grade at settlement. There is a function for exactly that, but it has no callers anywhere in the codebase — not in the dryer tool, not in settlement, not even in tests. Heat damage is inert.

## What works

- `heatDamageShare` (`src/farmbench/engine/drying.ts#heatDamageShare:461-473`) is a fully implemented, bounded [0,1] helper: below 60 °C or with zero exposure it returns 0 (`:469`); otherwise `heat = (dryingTempC − 60)/40`, `wetness = max(0, moisturePct − 15)/10 + 0.5`, and the share is `heat * wetness * exposureHours * 0.05` clamped to [0,1] (`:470-472`). The `HeatDamageInput` shape (`:450-455`) is also defined.
- `storageValueCents` (`drying.ts#storageValueCents:513-575`) is designed to price exactly this dockage: it takes an optional `damageShare` (`:520`) and subtracts `damageCents` from net value (`:564,573`). So the valuation plumbing for heat damage exists in prototype form.

## What is broken or missing for an AI agent

- **`heatDamageShare` has zero callers.** A caller search across `src/` and `tests/` finds it only at its definition (`drying.ts:461`). It is not imported by `src/farmbench/tools/registry/storage.ts`, by sale settlement, by `src/farmbench/engine/harvest.ts`, or by any test. It is also absent from the public barrels (`src/farmbench/public/engine.ts`). It is dead code.
- **`storageValueCents` likewise has zero callers.** No module passes a `damageShare` into stored-grain valuation, so even if a share were computed it would not reach NAV or cash. [[lat.md/crop-operations#Valuation and moisture]]
- **No caller can supply a drying temperature.** The `dry_batch` branch derives `targetMoisturePct`, `rateCentsPerBu`, `capacityBuPerHour`, `fuelLitresPerBu` and `availableHours` (`src/farmbench/tools/registry/storage.ts:443-454`), but there is no `dryingTempC` or `exposureHours` argument in the handler or in the fallback schema (`input-schema-fallbacks.json` `manage_storage` keys). The agent cannot even express "run the dryer hot", so the trade-off the persona is meant to manage does not exist.
- **Grading ignores heat entirely.** `grainGradeAfterDrying` (`src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying:798-807`) only regrades a `'high moisture'` lot — ≤15 % → `'US No. 2'`, ≤18 % → `'US No. 3'`, otherwise unchanged. `grainGradeAfterStorageDays` (`:809-825`) degrades grades with time but has no heat term. `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) covers `high moisture`, `feed`, `smoke_damaged`, `sample`, etc. but has no heat-damage variant. Over-drying a sound lot therefore cannot lower its grade or price.
- **Aeration fan heat is not modeled either.** `aerateGrainLot` (``drying.ts:586-677`) charges fan electricity but never raises grain temperature or computes a heat share; `mycotoxinRiskIndex` callers hard-code grain temperature to 20 °C (stage 6). There is no path from "warm weather + fan" to a heat-damage dockage.
- The only grade-linked dockage actually settled is moisture/mycotoxin (stage 6), which rewards *drier* grain, so the net incentive is to over-dry without penalty.

## How to fix

- Add `dryingTempC` (default from a catalog dryer profile, not the caller) and `exposureHours` to `manage_storage`'s `dry_batch` schema and handler; call `heatDamageShare({ dryingTempC, moisturePct, exposureHours })` there.
- Persist the realized share on the lot (e.g. `heatDamageShare`) and pass it through `grainGradeAfterDrying` to a new explicit grade such as `heat_damaged`, with a catalog-backed discount in `GRADE_DISCOUNTS`; alternatively route it through `storageValueCents` and have sale settlement use that net value instead of the raw `valueCents`.
- Calibrate the 60 °C threshold and 0.05 slope from the provisional register and add a seeded counterfactual: a lot dried hot must settle at strictly lower revenue than the same lot dried cool to the same moisture. Wire the assertion into [[lat.md/validity-evidence#Baselines]].
- Either wire `storageValueCents` into a real settlement path or delete it; do not leave two competing valuation helpers.

## Evidence

Source-verified: `drying.ts:450-473,513-575,586-677`; `crop-quality.ts:798-825`; `market-sale-paths.ts:22-37`; `storage.ts:443-454`; `input-schema-fallbacks.json` (`manage_storage`); public barrel `src/farmbench/public/engine.ts` (no heat-damage export). Caller map confirmed by source search across `src/` and `tests/`. Runtime probe unavailable (environment EIO), see folder README.
