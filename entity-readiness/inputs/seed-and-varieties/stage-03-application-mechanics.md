# Stage 3 — Application mechanics — `seed-* / variety ids`

`plant_field` completion sets population via `seedRateSeedsPerAcre`/`seedPopulationForCrop` and variety traits via `rankVarietiesCanonical`/`resolveVarietyTraits`. The prompt-cited `rankVarieties` is only an advisory read helper; live settlement uses `rankVarietiesCanonical`.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `seedRateSeedsPerAcre` sets effective seeds/acre at order creation | source-verified | PASS | src/farmbench/tools/registry-work-order-planting.ts:794; catalog/seed-populations.ts:193-206 |
| `varietiesForCrop`/`rankVarietiesCanonical` drive planting variety choice | source-verified | PASS | src/farmbench/tools/registry-work-order-planting.ts:634, :1297 |
| `seedPopulationForCrop` consumed at settlement | source-verified | PASS | src/farmbench/engine/crop-completion.ts:904 |
| `resolveVarietyTraits` reads catalog + engine traits at settlement | source-verified | PASS | src/farmbench/engine/crop-completion.ts#resolveVarietyTraits:331-370, :737 |
| `rankVarieties` is advisory-only (observe tool) | source-verified | FINDING (Low) | src/farmbench/tools/registry/observe.ts:1396; engine/varieties.ts:197 |
| Seed inventory required at planting | source-verified | PASS | src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder:1233, #consumeSeedInventoryForPlantOrder:1291 |

## Full trace

- **Public tool/action + exact schema.** `plant_field` requires field/crop/seed units; optional `varietyId`, `seedLotId`, `seedUnit`, `populationFactor`, machine/operator, zones.
- **Registration/availability.** `field-work.ts:104`; phase M/A/E; seed domain availability.
- **Handler.** `registry-work-order-planting.ts#createPlantWorkOrder` → inventory gate → `maybeActivateCropWorkOrder`.
- **Engine mutation.** Completion at `crop-completion.ts:2361` creates `field.cropStand` with population/variety traits; inventory consumed once.
- **Scheduler/Night caller.** `runTick:80`, `systems.ts:144`.
- **Persisted state/invariants.** `field.cropStand`, inventory seed lots; `invariants.ts:704-712` validates populationFactor ∈ (0,1].
- **Observation/alert.** `get_field_status`, variety/population read tools (`w3-read-tools.ts:97,380`).
- **Ledger/NAV.** Seed inventory book value consumed; stand value at harvest.
- **Exact source symbols.** `seed-populations.ts#seedRateSeedsPerAcre:193`, `#seedPopulationForCrop:214`; `varieties.ts#varietiesForCrop:189`, `#rankVarietiesCanonical:278`, `#rankVarieties:197`; `registry-work-order-planting.ts:634,794,1297`; `crop-completion.ts:331,737,904`.
- **Evidence class.** Source-verified; runtime not probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS. Finding: ranker citation drift.

## Stage verdict

**Partially functional** — population/variety settlement source-live; cited ranker is advisory.
