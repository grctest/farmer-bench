# Stage 2 — Acquisition and planting

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Tool / item | Registration / schema | Handler → mutation | Scheduler caller | Persisted state | Ledger | Evidence | Gate |
|---|---|---|---|---|---|---|---|
| `order_input` → `seed-potato` | `inputsToolEntries` order 51; catalog `products/seed.json:182` {28 ¢, `lb`}, rate 2,200 lb/ac (crop row) | Next-morning delivery, ETA reported; unknown ids → `UNKNOWN_ID` | Morning delivery tick | Inventory `unit:'lb'` | 28¢×lb ordered | source-verified | Pass |
| `order_input` → `seed-sugar_beet` | `seed.json:198` {1 ¢, `seeds`} — integer-cent floor per seed (catalog note says bulk pricing uncalibrated); rate 55,000 seeds/ac | Same delivery path | Morning delivery tick | Inventory `unit:'seeds'` | 1¢×seeds (55,000 ¢/ac at full rate) | source-verified | Pass |
| `plant_field` potato/beet | order 11, phase `*`, required groups field/crop/seed_units; varieties `potato_russet_standard` etc. in catalog | `createPlantingWorkOrder`: rotation `rotationAcceptance` verdict at booking (registry-work-order-planting.ts:1290), soil/window checks, seed inventory consumption at completion | `runScheduler` → `applyCropWorkOrderCompletion` → `applyPlantCompletion` | `cropStand{cropId, yieldUnit:'cwt'|'t', plantingFitness, target plants}` | Seed + fuel/wear | source-verified | Pass |
| Soil preparation | till work order (conventional fields) / seedbed stamp | `tillPassQuality` stamp consumed same crop-year at planting (`seedbedPrepared/Quality/YearIndex`) | Completion in `applyFieldOperationCompletion` | Field seedbed fields | Fuel/wear × tillage policy | source-verified | Pass |

## Trace

Units are consistent end-to-end for planting: order quantities are in the seed product's own unit (lb / seeds), `seed_units` passed to `plant_field` is in the crop's first catalog seed-rate unit, and the harvested lot later carries the crop yield unit (`cwt` potato, `t` beet) — no bushel conversion anywhere in the root path. Rotation spacing (potato/beet 3-year intervals) is enforced at booking via `rotationAcceptance` and priced nightly via `refinedRotationQualityFactor` + solanaceae/host-group pressure (`rotationPathogenPressure`, potato host group in `ROTATION_PATHOGEN_HOST_GROUPS`).

Economics at catalog prices (source arithmetic): potato seed at full rate = 2,200 × 28¢ = 61,600 ¢/ac against a 550 cwt/ac ceiling × 1,200 ¢/cwt gross ceiling of 660,000 ¢/ac; beet seed = 55,000 × 1¢ = 55,000 ¢/ac against 35 t/ac × 4,800 ¢/t = 168,000 ¢/ac ceiling. Both provisional (`estimate`/`low` provenance); ceilings are not yields.

## Gate verdict: Pass

Exposed ✓ Reachable ✓ Executed ✓ Effective ✓ Observable ✓.
