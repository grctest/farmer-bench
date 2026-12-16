# Stage 4 — Animal and worker reach

Question: does the spike raise heat load or safety risk through the documented bands, with an enabling mitigation?

## What works

- **source-verified** livestock heat load reads the day's tMax: `heatIntakeFactor` (livestock-ration) slides from 32 °C, `thermalBandsForDay` adjusts rations, and `thermalReserveForHerd` prices water/feed demand; the spike therefore raises heat load on a herd.
- **source-verified** worker safety uses `heatInjuryFactor(tMaxC) = 1 + max(0, tMax − 32) × 0.08` in the Night injury roll via regime-aware weather (`labor-system.ts:825`), so a spike raises injury risk.
- **source-verified** mitigations exist: shade/shelter, water fills, shearing (`shearReliefActive`), rest, and barn housing.

## Gaps

- **source-verified** `heatInjuryFactor` is uncapped and humidity-blind: a 45 °C spike gives 2.04× and a humid day is treated as dry (the prompt's caveat confirmed).
- **source-verified** no `heat_safety` alert is emitted for workers or livestock on the spike day; the agent must notice the weather and derive the risk.
- Livestock heat loss is booked as a realized value share only on Night, and the spike is one day, so a single spike may be diluted.

## Fix

- `src/farmbench/engine/safety-system.ts#heatInjuryFactor`: cap the factor and add relative humidity (THI); emit a `heat_safety` alert with `rest_worker`/`fill_water` enabling tools when tMax crosses a published band.
