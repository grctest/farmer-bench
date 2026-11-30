# Stage 3 — Application mechanics (`seed-* / variety ids`)

`seedPopulationForCrop`/`seedRateSeedsPerAcre` set the population band and `varietiesForCrop`/`rankVarieties` change the crop's maturity/yield choice, but the catalog population row is only partly persisted into the stand.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Population conversion | `seedRateSeedsPerAcre` (catalog/seed-populations.ts:203), `seedPopulationForCrop` (:224) | source-verified | present |
| Plant-order band check | `effectiveSeedsPerAcre` + out-of-band warning (registry-work-order-planting.ts:793-809) | source-verified | present |
| Variety ranking | `varietiesForCrop`/`rankVarieties` (engine/varieties.ts:194,228), `rankVarietiesCanonical` (:242) | source-verified | present |
| Persisted population | `populationFactor` + canola-only `targetPlantsPerAcre` (crop-completion.ts:965-968; phenology.ts:164,186) | source-verified | gap (F-02) |
| Caller-declared population | `populationFactor` bounded 0.2..1.5 (registry-work-order-planting.ts:1386-1402) | source-verified | present |

## Complete trace

- **Public tool/action:** planting work order with `seedLotId`, optional `variety`/`populationFactor`; `get_seed_population_guide`.
- **Registration/availability:** single ordered registry; dispatcher validation/normalization.
- **Handler:** computes effective seeds/acre from the catalog rate and warns when outside `seedPopulationBandFor`; ranks varieties by remaining GDD and frost risk.
- **Engine mutation:** `applyPlantCompletion` writes a `CropStand` carrying `populationFactor` and a canola-only `targetPlantsPerAcre`.
- **Scheduler/Night caller:** crop-zones and crop-completion consume the stand.
- **Persisted state/invariants:** generic planted/final population count is not stored on `CropStand` (F-02).
- **Observation/alert:** `get_seed_population_guide` reports band/planted/final stand (registry/w3-read-tools.ts:350-392).
- **Ledger/NAV:** seed expense posted once; `computeNav` (scoring.ts:757).

## Related findings

F-02 (population not fully persisted into stand).

## Resolved / now-fixed

**Partially resolved:** the historical "population never leaves the catalog" finding is partly closed by the live plant-order warning and the public population read tool; the persisted-stand half remains open.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-zones.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-02`. No runtime provider or full suite was run.
