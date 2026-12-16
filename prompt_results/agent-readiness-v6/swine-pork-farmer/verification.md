# Verification - swine/pork farmer

## Recorded inputs

Seed `13`, ruleset `realism_v1`, opening `standard`, horizon 365 days, livestock detail `individual`. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Group | Evidence |
|---|---|
| Species/ration | `ANIMAL_IDS` includes `swine` (`src/farmbench/catalog/schemas.ts:319`); `SPECIES_RATIONS.swine` requires cattle-grain, soy-meal, fodder-roots, mineral-mix (`src/farmbench/engine/livestock-ration.ts:79-83`) |
| Growth/FCR | `feedForGainKg` (`src/farmbench/engine/calibrated-livestock.ts:148`), re-export only in `src/farmbench/engine/livestock.ts:4-9` (F13-01) |
| Breeding/health | `thiConceptionPenalty` (`src/farmbench/engine/livestock-breeding.ts:350`), `gestationLossProbability` (`:363`) |
| Curing | `PROCESSING_LINES.curing` (`src/farmbench/engine/value-added-processing.ts:129`), pork input (`:141`), cure deadline notice (`:1279-1285`) |
| Market rhythm | `manage_markets` actions `enable`/`calendar`/`bid`/`weight` (`src/farmbench/tools/registry/market-rhythm.ts:64,70,79,173`) |
| Sale gate | `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:471`), `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:461`), `speciesForLivestockProduct` (`:128`) |

## What the source establishes

- The swine loop has registered tools for acquisition, feeding, breeding, health, welfare, processing and sale, with shared gates and once-keyed settlement.
- The published `feedForGainKg` helper is not consumed.

## What the source cannot establish

- A profitable or even processor-accepted-weight 365-day swine cycle on a fixed seed.
- Runtime dispatcher success (no probe run).
