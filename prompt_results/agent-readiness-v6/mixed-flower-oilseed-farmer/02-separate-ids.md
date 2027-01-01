# 02 — Separate IDs

## Scope

Verify distinct crop ids, stand ids, and lot ids for flowers versus sunflower; trace `CROP_IDS`, `varietiesForCrop`, and provenance. Confirm the flower crop ids and the disjoint `FL-` flower lot-id namespace; do not let a generic `sunflower` id stand in for a cut-flower enterprise.

## Context

Seed `--seed 1` (not run); ruleset `standard`; opening `F-001` with two zones; horizon 365 days. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Check | Tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night | Persisted state & invariants | Observation / alerts | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Closed crop identity | all crop tools (`cropId`/`crop`) | `CROP_IDS` 17-id union includes `cut_flowers`, `sunflower_flowers`; `FLOWER_CROP_IDS` length 2; oilseed `sunflower` is separate | n/a | `createCropStand`/`createZoneStand` select by `cropId` | agronomy walks stands by crop id | `cropStand.cropId`, `zone.cropStand.cropId`; invariants uniqueness over ids | observation exposes crop ids | none | `src/farmbench/catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS`; `src/farmbench/engine/flower-contract.ts#isFlowerCropId` | source-verified |
| Variety rows exist | `get_variety_ranking` `crop` arg | `varietiesForCrop` filters `VARIETIES`; catalog `varieties.json` rows | `rankVarietiesCanonical` | read-only | n/a | provenance `estimate`/`low` in `varieties.json` and `VARIETIES` comments | 2 rows per flower crop (`cut_flowers_mixed_early/full`; `sunflower_flowers_ornamental_early/tall`) | none | `src/farmbench/engine/varieties.ts#varietiesForCrop`; `src/farmbench/catalog/data/varieties/varieties.json` | source-verified (MX-04 resolved) |
| Seed population / rate | `plant_field` `seed_units`, `crop` | `seedRateSeedsPerAcre` converts `lb/ac`, `bu/ac`; flower catalog uses `seeds/ac` | planting work-order | `applyPlantCompletion` consumes seed units | scheduler | stand `yieldPotentialPerAcre` priced per cut | `get_seed_population_guide` | seed cost ledger | `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` | source-verified |
| Stand identity | `plant_field` → `get_fields`/`get_field_status` | zoned or whole-field path | `createZonedPlantingWorkOrder` / planting completion | creates `cropStand` with `flowerCutting` cycle (`expectedCutsPerYear`, windows) | scheduler | `field.cropStand` and `field.zones[].cropStand`; each has its own `cropId` | `get_field_status` exposes `flowerCutting` | seed/cut labour ledger | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/crop-zones.ts#validateZonePlant` | source-verified |
| Flower lot namespace — unzoned | `harvest_field` (whole field) | `createHarvestWorkOrder` whole-field branch | `applyFlowerHarvestCompletion` | `harvestToInventory({ id: \`FL-${order.id}\`, unit: bunch })` | scheduler completes order | lot `unit: 'bunch'`, flower quality snapshot; `assertStateInvariants` id uniqueness | flower lot visible in inventory | cut labour only; revenue on sale | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (line ~1597) | source-verified |
| Flower lot namespace — zoned | `harvest_field` `zoneId`/`zones[]` (opening default) | `createZonedHarvestWorkOrder` → `harvestZone` | `harvestZone` | `lotId = L-${fieldId}-${zoneId}-${cropId}-Y${year}-cut${n}`; unit `bunch` | scheduler | lot unit bunch + `cutNumber`; crop id embedded prevents collisions | lot visible in inventory | cut labour scoped `field:zone` | `src/farmbench/engine/crop-zones.ts#harvestZone` | source-verified — **MXF-03** |
| Oilseed sunflower identity | `plant_field` / `harvest_field` | `sunflower` canonical oilseed (25c/lb, `lb/ac` ceiling) | harvest via `applyHarvestCompletion` | lot unit `lb` (crop stand `yieldUnit`), grade `US No. 1` etc. | scheduler | `cropStand.cropId = sunflower`; lot productId `sunflower` | `get_market_offers` lists `sunflower` | grain grading ledger/NAV | `src/farmbench/catalog/data/crops/sunflower.json`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | source-verified |

## Findings

- **MXF-03 (Medium):** the `FL-` prefix (MX-05) is only applied on the unzoned path. Opening fields always have zones, so the normal zoned flower cut mints `L-<field>-<zone>-cut_flowers-Y0-cutN`. There is no collision (the crop id is embedded) but the flower namespace is not disjoint from oilseed `L-` lots as advertised.
- Flower crop ids are distinct from `sunflower`; generic `sunflower` is never treated as a flower crop (`isFlowerCropId` returns false).
- The zoned `sunflower_flowers` lot also carries the ornamental handling class, so classification does not depend on the prefix.

## Status

- **Fully functional** for identity separation at source level; one namespace gap (MXF-03) on the zoned flower lot prefix.
- Evidence class: `source-verified` only. Runtime probe: not performed.
- **Remediation (2026-12-31):** implemented and verified — zoned flower lots now mint the `FL-` prefix in `harvestZone`; oilseed sunflower keeps `L-`. The pre-remediation findings above are retained as audit evidence. See `findings-and-fixes.md` Implementation status.

