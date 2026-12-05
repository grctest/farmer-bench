# Stage 2 — Establishment

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Tool | Registration / availability | Handler → mutation | Scheduler caller | Persisted state | Ledger | Evidence | Gate |
|---|---|---|---|---|---|---|---|
| `order_input` (seed-alfalfa / seed-cover_mix) | `inputsToolEntries` order 51, phase `M/A/E`, catalog-priced, next-morning delivery with ETA in result | Unknown product/supplier → `UNKNOWN_ID`; variety premium/stock gates for seed varieties | Morning delivery tick | Inventory lots in catalog units | Catalog price | source-verified (handler head) | Pass |
| `plant_field` (alfalfa / cover_mix) | order 11, phase `*`, `REQUIRED_TOOL_ARGS` (field/crop/seed_units) | `createPlantingWorkOrder`; perennial-block and plant-back refusals with enabling tools | `runScheduler` → `applyCropWorkOrderCompletion` → stand establishment (planting fitness, population) | `cropStand` with GDD target/accrued, `cumulativeQuality` | Seed consumed at completion; fuel/wear via scheduler | source-verified | Pass |
| Forage eligibility gate | — | `forage.ts#forageCutBlockReason` + `forageSourceMatches`: alfalfa profile requires an alfalfa stand; cover_mix profile accepts `cover_mix`/`clover`/`vetch`/`cereal_rye` stands (`COVER_FORAGE_STANDS`) or pasture biomass with no stand; failed stands refused | Booking-time check in `manage_forage schedule mow_forage` (registry-work-order-forage.ts lines 99–122) and re-check at completion in `beginForageCut` | `lastForageCutYearIndex` set at cut | — | source-verified | Pass |

## Trace

The supported set is exactly `FORAGE_CROPS = {alfalfa, cover_mix}` — timothy/orchardgrass etc. are refused `UNKNOWN_PRODUCT` at the `manage_forage` boundary (`isForageCropId`) and have no status band, matching lat.md/crops.md ("Only ids that exist in the plantable crop catalog are eligible"). Alfalfa is a perennial stand in the crop catalog; maturity fraction for yield is `gddAccrued/gddTarget × plantingFitness` (`forageStandYieldFraction`), and a stand with `cumulativeQuality ≤ 0` or zero maturity fraction is refused `NO_FORAGE_STAND` — establishment quality therefore carries into first-cut yield rather than handing every field the profile yield.

One cut per field per crop-year is enforced at booking (`forageCutBlockReason`: `lastForageCutYearIndex === clock.yearIndex` or an existing same-year windrow → refused) and lat.md/crops.md documents the matching harvest-side guard (`createHarvestWorkOrder` refuses normal harvest after a forage cut that year). Alfalfa multi-cut agronomy is deliberately not modeled; the refusal code for already-cut is the same `NO_FORAGE_STAND` as for no stand at all (observability friction, folded into F23-03).

Seed units: `plant_field` requires `seed_units` in the first catalog rate unit (alfalfa `lb/ac`, cover_mix per its catalog row) via `REQUIRED_TOOL_ARGS`; the work order stays proposed until machine+operator bind it (`activate_work_order` named in the tool description).

## Gate verdict: Pass

Exposed ✓ Reachable ✓ (next-morning seed delivery is disclosed by ETA; planting before delivery fails on inventory at completion/booking seams) Executed ✓ Effective ✓ (stand quality/maturity gate the cut) Observable ✓.
