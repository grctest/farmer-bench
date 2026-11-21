# Stage 1 — Orientation

## Intended behavior

Before capital is committed, the agent should be able to see what an orchard block is: bearing year, payback-vs-horizon, care windows, costs, and overdue-care alerts. `lat.md/crops#Orchard and perennial husbandry` specifies that `get_perennial_status` "reports years-to-bearing and flags blocks whose payback exceeds the 365-day scored horizon," and that orchard ids stay out of the annual crop catalog. `lat.md/tool-catalog#Crop and animal expansion` lists the perennial-block tool group; `lat.md/tools#Observations` says alerts and deadlines reach the agent through observation.

## What works now

- `get_perennial_status` (read-only, phase `*`, `src/farmbench/tools/registry/perennial-blocks.ts:289-367`) reports each block's `yearsToBearing`, `salvageValueCents`, `costVsRealizableValue`, `paybackBeyondHorizon`, and a `warning` string, plus aggregate `alerts` and `horizonWarning` (`:310-363`). The payback predicate is no longer bearing-age-only: it is `yearsToBearing > 0 || costVsRealizableValue <= 0` (`:334-336`).
- **NEW since v2:** `get_perennial_profiles` (read-only, phase `*`, `:238-288`) publishes every profile's bearing age, dormant/thin windows, establishment cost, per-acre yield and price bands, `realizableValueCentsPerAcre`, `noMonetizationPath`, `yearsToBearing`, and the four training systems with yield/cost factors. Probe (day 1, seed 1): apple profile returns `bearingAgeYears:4`, windows `350-70`/`100-160`, `establishmentCostCentsPerAcre:1800000`, `realizableValueCentsPerAcre:900000`, `noMonetizationPath:true`, `yearsToBearing:4`.
- `get_crop_guide {crop:'apple'}` now returns a `perennial` sub-object with the full profile, `noMonetizationPath:true`, and `enablingTool:'get_perennial_profiles'` (`src/farmbench/tools/registry/observability.ts:1041-1051`). Probe confirmed.
- Fruit ids are absent from `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-59`), so no catalog-validated planting path can plant them. `plant_field` on a block field is separately refused (stage 2).
- Care alerts from `perennialBlockAlerts` are folded into observation (`src/farmbench/engine/observe.ts:917`) and are labelled with windows, lateness, severity and `enablingTool` (stage 3). A `perennial` profit lever is published (`src/farmbench/engine/profit-opportunities.ts:53-57`).

## What is broken or missing now

- With no block present, `get_perennial_status` still returns only `{blocks:[],alerts:0,horizonWarning:null}` (probe). The pre-commitment signal now exists but lives in a **separate tool** (`get_perennial_profiles`) and in `get_crop_guide`; the agent must discover it. This is a discoverability residual, not a missing capability (S-03 largely fixed).
- The payback warning is **not** pushed into `buildObservation`; only care alerts are (`src/farmbench/engine/observe.ts:917`, no `payback` field). A text-only agent that never calls the perennial tools will not see the over-horizon flag (V3-03, Low).
- `get_perennial_status.salvageValueCents` is `field.acres × establishmentCostCentsPerAcre × trainingSystemCostFactor` (`src/farmbench/tools/registry/perennial-blocks.ts:318-325`), but actual establishment and removal use the factor-free `perennialBlockValueCents` (`src/farmbench/engine/perennial-blocks.ts:117-126,507`). Probe (vertical_shoot): status `75,600,000¢` vs actual removal `72,000,000¢` (V3-01).

## Exact fixes

1. (Low) Add a `perennial`/`paybackBeyondHorizon` alert to `src/farmbench/engine/observe.ts#buildObservation`, sourced from the same predicate at `src/farmbench/tools/registry/perennial-blocks.ts:334-336`, so the over-horizon warning reaches the agent without an explicit tool call.
2. (Medium) Make `get_perennial_status.salvageValueCents` call the same factor-free `perennialBlockValueCents` used by `removeBlock`, or make `establishBlock`/`removeBlock` honour `trainingSystemCostFactor`; do not publish a number the settlement path does not use (V3-01).
3. (Info) No fix needed for profile disclosure or catalog separation; both are implemented and probe-verified.
