# Stage 4: Best and worst use

Entities `seed-*` / variety ids. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Best use: matching maturity | `rankVarieties` discounts a variety whose `gddToMaturity` exceeds remaining season GDD and discounts frost risk by cold tolerance (`src/farmbench/engine/varieties.ts:198-238`); the same remaining-GDD authority is shared with replant advice (`:244-255`). | source-verified |
| Best use: catalog traits | Catalog varieties carry maturity offset, yield potential, disease resistance and price premium (`src/farmbench/catalog/varieties.ts`; `varieties.json` rows). | source-verified |
| Best use: population | Under-seeding lowers the stand's `populationFactor`, which enters `yieldPotential` (`src/farmbench/engine/crop-completion.ts:1116`), so rate matters. | source-verified |
| Worst use: out-of-band | `populationWarning` reports an out-of-band seeds/ac but does not refuse (`src/farmbench/tools/registry-work-order-planting.ts:1039-1048`). | source-verified |
| Worst use: late planting | Late planting takes the priced slope and can void insurance (`src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`). | source-verified |
| Worst use: wrong variety | A variety id unknown to both engine and catalog is refused with the available list (`src/farmbench/tools/registry-work-order-planting.ts:735-754`). | source-verified |
| Coverage gaps | No variety exists in either source for barley, dry bean, pumpkin, sugar beet or cover mix (`src/farmbench/engine/varieties.ts:30-186`; `varieties.json`). | source-verified |

## Trace

- Public tools: `plant_field`, `get_crop_guide`, `get_seed_population_guide`.
- Engine mutation: stand `populationFactor`, `varietyId`, `gddTarget`, yield factor (`src/farmbench/engine/crop-completion.ts:1031-1116`).
- Persisted state: `CropStand`.
- Observation: field status stand rows; seed population guide.

## Findings

- **S-1 (Medium):** variety coverage is incomplete. Five crops (barley, dry bean, pumpkin, sugar beet, cover mix) have no variety in the engine table or the catalog, so the "seed and variety choices are distinct" contract holds only for the other crops (`src/farmbench/engine/varieties.ts:30-186`; `src/farmbench/catalog/data/varieties/varieties.json`).
- **S-3 (Low):** the canonical ranking can list the same variety id twice. `rankVarietiesCanonical` concatenates engine rows and catalog rows without de-duplicating by id (`src/farmbench/engine/varieties.ts:293-327`), and `corn_early_95rm`, `canola-early-1000gdd`, `canola-full-1100gdd` exist in both sources with identical ids.
- **S-5 (Low):** sugar-beet population rests on a hardcoded 55,000 seeds/lb tied to a provisional 1 lb/ac rate (`src/farmbench/catalog/seed-populations.ts:41-46, 83`); a catalog rate change silently moves the population.

## Stage verdict

**Partial.** Variety choice genuinely changes maturity, yield and risk, but coverage is incomplete and the merged ranking has duplicate ids.
