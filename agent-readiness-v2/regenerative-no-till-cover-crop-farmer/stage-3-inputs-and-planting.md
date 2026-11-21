# Stage 3 — Inputs and planting

**Question:** can the agent order seed, plant the cash crop, plant a companion cover, apply all four amendments, and read status back as real mutations?

## Intended behavior (design docs)

- `lat.md/machinery-labor.md#Inputs and upkeep` — `order_input` buys inputs through `placeInputOrder`.
- `lat.md/crops.md#Intercropping and polyculture` — `INTERCROP_PROFILES` publishes clover/vetch/cereal-rye seed cost, competition, N credit and forage; `plantIntercrop` plants one companion.
- `lat.md/crops.md#Soil amendments and biologicals` — `AMENDMENT_PROFILES` publishes compost/biochar/mycorrhizal inoculant/seed treatment; `applySoilAmendment` charges the fertilizer account and stores a capped dated record.
- `lat.md/tool-catalog.md#Field and animals` / `lat.md/tool-domains.md#Schema fallbacks` — native callers must be able to pass real arguments.

## What works now (verified, seed 1)

- `plant_intercrop({ field_id:'F-001', companionId:'clover' })` → `OK`, `costCents: 128000` (40 ac × 3,200¢), sets `field.intercrop` and adds 2,400 kg/ha forage with a balanced `seed` debit (`src/farmbench/engine/intercropping.ts:93-141`). Real mutation + settlement.
- `apply_soil_amendment` for **all four** products applied successfully in a single session (compost `168000¢`, biochar `392000¢`, myco `104000¢`, seed treatment `60000¢` on 40 ac), storing capped dated records and posting `fertilizer` debits (`src/farmbench/engine/soil-amendments.ts:99-160`).
- `get_amendment_status({ field_id })` and `get_intercrop_status({ field_id })` return real computed factors/records; the probe showed `qualityFactor: 0.93` for clover (competition active) and the amendment list/uptake/water/N values.
- **RN-5 FIXED:** the generated provider schema for `get_amendment_status` now includes `fieldId` via `COMMON_TOOL_ARG_KEYS` merge (`src/farmbench/tools/input-schema-fallbacks.ts:24-59,144-152`). The v1 "action-only schema" blocker is gone.
- **RN-1 / RN-2 FIXED:** a 45-day dispatcher probe with planted corn + all four amendments completed with no crash; soil N identity held (`nitrogenKgHa ≈ nitrate + ammonium`) and quality never escaped `[0,1]` (details in Stage 4).
- Registries are imported exactly once into the canonical registry (`src/farmbench/tools/registry/intercropping.ts:19-114`, `src/farmbench/tools/registry/soil-amendments.ts:17-77`); phase `M/A/E` for mutations, `*` for reads.

## What is broken / missing now

- **`order_input` / `plant_field` argument friction (probe, not a code defect):** `order_input({ productId:'corn_seed' })` returned `UNKNOWN_ID` (empty product id — the handler expects the catalog product id, here `seed-corn`); `plant_field` requires `seed_units` in the schema (file-work order creation, `src/farmbench/tools/registry-work-order-planting.ts:241-252,865-875`). The correct call worked: `{ field_id, crop:'corn', seed_units:40, machine_id:'utility_tractor_75', operatorId:'W-owner' }` → `OK`. An agent must discover these exact argument names from the closed schema.
- **NEW RN-16 (Low):** `INTERCROP_PROFILES[*].forageKgHa` is added to `field.forageKgHa` at planting (`intercropping.ts:126-127`) with no biomass-growth curve; termination can be called the next day and still banks the full per-species N credit and 60% residue (Stage 5). There is no maturity gate.
- **RN-10 (Medium, still-open, low impact):** `graze_cover_crop` is registered with no availability predicate (`src/farmbench/tools/registry/intercropping.ts:43-69`). On the standard opening (which includes a layer herd) a probe with `herdId:'H-001'` actually succeeded (`OK`, `costCents:520`); with a non-existent herd the engine still returns `UNKNOWN_HERD` (`src/farmbench/engine/intercropping.ts:171-175`). The residual check `available <= RESIDUAL_MIN_CM * 100` compares kg/ha to cm×100 (`:176-183`) — a unit mismatch. Grazing is not required for this persona: `terminate_intercrop` works standalone.
- No tool previews the *total* amendment + cover seed bill before purchase; each tool returns only its own cost. The full stack on 40 ac costs `724,000¢` (Stage 7).

## Exact fixes

1. Add `available: (state) => state.livestock.length > 0` and `prerequisite: 'livestock'` to the `graze_cover_crop` entry (`src/farmbench/tools/registry/intercropping.ts:43-69`), following the pattern in `src/farmbench/tools/registry/animal-care.ts`, and fix the residual comparison to use a kg/ha threshold (`intercropping.ts:176-183`).
2. Gate `terminateIntercrop` on a minimum stand age/biomass (e.g. `age >= 30` days) or scale the N credit by a documented biomass/mineralization curve so same-day termination is not equally rewarded.
3. Add a `get_input_budget` read that sums cover seed + amendment costs for a field from `INTERCROP_PROFILES` and `AMENDMENT_PROFILES`, so an agent can price the stack before buying.
