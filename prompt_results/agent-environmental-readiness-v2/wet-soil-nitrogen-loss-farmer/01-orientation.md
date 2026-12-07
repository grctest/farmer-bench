# Stage 1 — Soil N pool orientation

Does the agent see mineral N and saturation state before deciding?

## What works

- `get_nutrient_status` returns `soil.nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `ph`, lime status and sufficiency rows (`src/farmbench/tools/registry/observability.ts:2597-2615`).
- `get_nitrogen_balance` returns `soilNitrateKgHa`, `waterFilledPoreSpace`, today's denitrification and leaching estimates, `anaerobicGateOpen` and `seasonPrecipMm` (`src/farmbench/tools/registry/observability.ts:2623-2676`).
- `get_field_status` publishes WFPS and `trafficabilityReason` (`src/farmbench/tools/registry/observability.ts:599-601`).
- Baselines are texture-specific (`SOIL_NITROGEN_BASELINES`, `src/farmbench/engine/soil.ts:102-146`), seeded into nitrate/ammonium at `createSoil` (`:191-214`).

## What is broken or missing for an AI agent

- The read exposes the *current* nitrate pool but not the season ledger of what has mineralized, denitrified or leached (F-4). The agent cannot see cumulative loss, only today's estimate.
- `get_nutrient_status` reports `nitrogenKgHa` (total mineral) and `get_nitrogen_balance` reports nitrate separately; the two use different denominators (`field.soil.nitrateNitrogenKgHa ?? field.soil.nitrogenKgHa`), so an agent comparing them can see a mismatch that is not a bug but is unexplained.

## What is live

Orientation reads persisted soil state through the same helper the simulation writes.
