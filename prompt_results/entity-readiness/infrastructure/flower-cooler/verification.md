# Verification - The flower cooler (flower_cooler)

## What was verified

Every claim in this pack is labelled with one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (from a checked-in artifact or catalog), **runtime-probed** (from an executed run), or **historical** (an earlier audit or changelog statement).

This pack is a source-only audit: no `bun test`, no full check chain and no live model provider were run. No fixed-seed 365-day run was executed, so runtime success is not claimed anywhere.

## Source and corpus inspected

Shared corpus read once for this session: the non-test Markdown under `lat.md/` (module map, machinery-labor, scheduler, simulation, weather, land-water, finance, finance-night, scoring, crop-operations, catalog docs, tools docs, flowers, livestock, enterprise economics, marketing channels, environmental systems, events-markets, information programs, spatial realism, state model/invariants/seams, engine support, design decisions, error model, glossary), plus root `README.md` and `CHANGELOG.md`.

Pack-specific source inspected:

- `src/farmbench/engine/infrastructure-assets.ts (FLOWER_COOLER_BUILD_SPEC, FLOWER_COOLER_CAPITAL_CENTS, buildFlowerCoolerStructure, flowerCoolingGate, flowerCoolerCapacityGate, COLD_STORE_FLOOD factors)`
- `src/farmbench/tools/registry/storage.ts#holdFlowers`
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`
- `src/farmbench/engine/flower-quality.ts`
- `src/farmbench/engine/flower-enterprise.ts (budget, operating cost, disposal)`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`

## Probes

None. No dispatcher probe was authorized, so every dynamic path is marked not re-probed.

## Limits

Source inspection proves registration, wiring and arithmetic; it cannot prove that a seeded dispatcher path succeeds. Economic conclusions are arithmetic on published catalog and engine constants, not a profitable seed.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates |
| committed-artifact | catalog rows and checked-in reference artifacts |
| runtime-probed | nothing in this pack |
| historical | earlier audit IDs cited by the prompt notes |

Back to the [pack index](README.md).
