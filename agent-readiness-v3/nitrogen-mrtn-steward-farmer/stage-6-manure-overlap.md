# Stage 6 — Manure overlap (alternate N source)

Manure nutrient bands, incorporation timing and volatilization offer an alternate N source; the persona does not run a livestock enterprise, so this path must be externally sourced or seeded.

## Intended behavior

`lat.md/environmental-systems.md#Manure application`: `calculateManureNutrients` derives N/P/K from profile bands, `manureVolatilizationLossFraction` selects incorporation loss bands, and `manureIncorporationTiming` cuts efficacy for late surface broadcast; setbacks and winter bans are calibrated. `lat.md/tool-catalog.md` places `apply_manure` / `manage_manure` on the surface.

## What works now

- The engine math is complete and calibrated: `MANURE_INCORPORATION_LOSS` (`src/farmbench/engine/manure-application.ts:265`), `manureVolatilizationLossFraction` (`:280`, 2% immediate / 10% ≤24 h / 22.5% 1–4 d / 40% surface past 4 d), `calculateManureNutrients` (`:423`, year-one availability × volatilization, elemental P/K conversion) and `manureIncorporationTiming` (`:668`, efficacy 0.7 past 96 h surface). These are also used by the spatial path (`src/farmbench/engine/spatial-nutrients-spray-health.ts:892`) and manure storage (`src/farmbench/engine/manure-storage.ts:529`).
- `apply_manure` is registered (`src/farmbench/tools/registry/manure.ts:622`) and its handler (`applyManure`, `:161`) reads field/herd, quantity, method and calibrated timing; on a direct dispatcher call with valid args it computes a real `soilApplication` and mutates field N/P/K. `get_manure_applications` reads the records. `manage_manure` (storage/compost) exposes the facility path.

## What is broken or missing now

- **The provider-facing `apply_manure` schema omits every required argument** (NM-3, High). Inspecting `findTool('apply_manure').inputSchema.properties` (`probe-nitro-apply.ts`) shows the closed schema has `field_id`, `fieldId`, `herd_id`, `herdId`, generic common keys — but **no `manure_kg`/`manureKg`, no `application_method`/`applicationMethod`, no `hours_to_incorporation`/`hoursToIncorporation`, and none of `water_class`, `snow_cover_cm`, `ground_frozen`, `permanent_vegetated_buffer_ft`, `animal_unit_capacity`, `emergency_dnr_variance`**. Because the schema is closed (`additionalProperties:false`, `src/farmbench/tools/registry.ts:234-246`), a native tool-calling agent cannot send the two required args; only the permissive dispatch-validation schema lets a hand-written probe through. The tool `description` documents these keys but the generated schema does not expose them.
- **No manure at opening.** The seeded `H-001` layer herd has `manureKg: 4.4375` after a day of simulation and `0` at day 1 (`probe-nitro-stages.ts`, `probe-nitro-apply.ts`), so even a valid call returns `INSUFFICIENT_INVENTORY`. For a crop-only nitrogen steward there is no purchased-manure input product and no direct nutrient-manure tool; the alternate N source is effectively unreachable without first buying livestock, which the persona excludes.
- **Nutrient cost is not modeled for manure.** The tool description states "application labor, machinery, and cost are not modeled" (`src/farmbench/tools/registry/manure.ts:627`), so if the schema were fixed, manure would be free N — an economic loophole versus paid fertilizer (55¢/lb).
- `nitrateCreditDecay`-style timing for manure is not exposed; incorporation losses only reach the result through `calculateManureNutrients` inside `apply_manure`.

## Exact fixes

1. Add the real `apply_manure` arguments to its generated schema: register `manure_kg`/`manureKg`, `application_method`/`applicationMethod`, `hours_to_incorporation`/`hoursToIncorporation`, `water_class`, `snow_cover_cm`, `ground_frozen`, `permanent_vegetated_buffer_ft`, `animal_unit_capacity`, `emergency_dnr_variance` in `TOOL_ARG_KEYS_BY_NAME` (or `COMMON_TOOL_ARG_KEYS`) in `src/farmbench/tools/input-schema-fallbacks.ts:11-145`, then regenerate `input-schema-fallbacks.json` (NM-3).
2. Add a catalog-priced `manure` input product (or a `buy_manure` tool) so a crop-only steward can source N without owning a herd, and charge application labor/machinery through the existing `postLedgerEntry` path so free-N arbitrage is closed.
3. Give the seeded opening state a small starting manure stock (or document that the path requires a herd) so `apply_manure` is reachable in a 365-day run without a livestock pivot.
