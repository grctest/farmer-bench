# manure-storage-weather-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Per-head accrual, single-debit applications, Night overflow/compost with turn labour, single-writer export and settled lots are live; even fill split, missing status fields and the hardcoded weather seed stay resolved. Three gaps remain (1 Medium, 2 Low): the compost winter-spread gate uses generator weather, status emits alert ids only, and no paired storage/export counterfactual lens exists.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: physical pit, lagoon and stackpile fill, winter-spread bans, overflow, haul export and finished-compost application settle real cash and nutrient value

## Design docs read first

`lat.md/environmental-systems.md#Manure storage and valorization` — facility capacity, fill and composting. `lat.md/environmental-systems.md#Manure management` — per-head accrual and application records. `lat.md/environmental-systems.md#Manure application` — setbacks and winter-spread rules. `lat.md/environmental-systems.md#Waste handling` — overflow and disposal consequences. `lat.md/weather.md#Daily weather` — frozen and wet days that gate spreading. root `README.md`.

## Key source symbols (source-verified)

- manure-storage.ts#registerManureFacility (:334), #dailyManureKg (:470), #advanceManureStorageNight, #haulManure (:664), #applyFinishedCompost (:888)
- tools/registry/manure-storage.ts#manureStorageToolEntries; manure-management.ts#mmpCadenceStatus (:92)
- diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG (:290); waste-system.ts#POLLUTION_RIDER_PREMIUM_RATE (:662)
- finance-system.ts:201 Night caller; weather.ts#dailyWeather

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Accrual And Single Debit](stage-2-accrual-and-single-debit.md) · 3. [Night Effects](stage-3-night-effects.md) · 4. [Compost Gates](stage-4-compost-gates.md) · 5. [Export](stage-5-export.md)

## Finding count: 3 (1 Medium, 2 Low); 1 resolved since the prior audit

1. **Medium** — Compost winter-spread gate uses generator weather, not regime-aware weather.
2. **Low** — Status emits alert ids only, dropping message/severity/enabling tool.
3. **Low** — No paired storage/export counterfactual lens.
- **Resolved:** Uneven fill split / missing status fields / hardcoded weather seed.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
