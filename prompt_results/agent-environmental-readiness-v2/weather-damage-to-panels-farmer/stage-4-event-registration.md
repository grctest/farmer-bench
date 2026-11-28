# Stage 4 — Event registration

Question: do extremes register as damaging events, and do all damage paths write value canonically?

## Design intent

`lat.md/events-markets.md` defines events that mutate assets; `lat.md/enterprise-economics.md` requires canonical resale-basis updates on condition change.

## What works (source-verified)

- `events.ts#createEventSystem` (`:290`) rolls extremes, registers triggered events, and routes storm ids through `applyStructureWeatherDamage` (`infrastructure-assets.ts:751`) and machine damage (`#applyMachineStormDamage`, `:874`).
- Flood and storm paths call `machinery.ts#applyStructureConditionWrite` (`:433`), stamping `fullResaleValueCents`.

## What is broken / missing for an AI agent

- **F-03 (Medium):** the fire branch (`events.ts:472-484`, `:523-531`) subtracts 25 condition points with a raw spread and never updates the resale basis, so `scoring.ts#structureWriteDownCents` uses its fallback.
- **F-04:** fire uses a separate literal rather than a calibrated band.

## How to fix

Call `applyStructureConditionWrite` in the fire branch; add an invariant tying any `condition < 100` to a stamped resale basis.
