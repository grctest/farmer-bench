# Stage 02 — Housing and siting: best and worst

Evidence class: `source-verified` (2026-12-28). Verdict: **Partially functional** — the pasture/rest/overstocking/shear-relief mechanics are live, but pre-purchase siting disclosure is missing (SH-01, SH-04).

## What is expected

Best: managed pasture with rested paddocks, no overstocking, dry lying area, and shear/heat relief before a hot spell. Worst: overstocked or continuously grazed paddock, wet pen, hot exposed siting. Siting and heat should be disclosed before the agent commits stock.

## Evidence matrix

| Gate | Observation | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `assign_pasture`, `establish_paddock`, `rotate_pasture`, `check_rotation`, `graze_paddock`, `heat_paddock_water` are registered livestock-domain tools | `src/farmbench/tools/registry/housing.ts` ~1142–1340 | source-verified |
| Exposed | `buy_livestock` exposes `housing: confined|range` and optional `housingId` | `livestock.ts` buy entry | source-verified |
| Reachable | Species cap `HERD_HOUSING_CAPS.sheep = 80` enforced on the buy path (`HOUSING_CAP_EXCEEDED`) | `buyLivestock` (`registry-livestock-sales.ts` ~2001) | source-verified |
| Reachable | `rotate_pasture` gates on destination fence, capacity, water and the 21-day rest (`PASTURE_REST_REQUIRED`) | `rotate_pasture` description + `invokeRotatePasture` | source-verified |
| Reachable | Paddock rest floor `PADDOCK_REST_DAYS_REQUIRED=21`, `RESIDUAL_MIN_CM=8` | `src/farmbench/engine/grazing.ts:68,70` | source-verified |
| Executed | `grazePaddock` depletes forage, sets `restDays=0`, records overgrazing and lowers the forage ceiling (`OVERGRAZE_CEILING_FACTOR`) | `grazing.ts` `grazePaddock` ~270–320 | source-verified |
| Executed | Stocking density → condition penalty and mortality uplift applied on every tick when pasture is present | `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift` consumed in `livestock-tick.ts:1326–1342` | source-verified |
| Executed | `restPaddockGrowth` recovers the ceiling and decays parasite load (`PARASITE_DECAY_PER_REST_DAY=0.95`) | `grazing.ts` ~340–430 | source-verified |
| Executed | `HERD_HOUSING_CAPS.sheep` is also the welfare space denominator and heat density ratio | `livestock-welfare.ts:98`, `livestock-tick.ts:260`, `livestock-husbandry.ts:219` | source-verified |
| Effective | Wet/poor pen bedding lowers gain (`PEN_CONDITION_GAIN_BANDS`) and raises introduction risk | `penConditionGainFactor`, `penConditionBand` (`livestock-husbandry.ts`) | source-verified |
| Effective | `shearReliefActive(herd, ordinal)` is a real persisted state derived from `herd.care.lastShearYearIndex/lastShearDay` (120-day window) | `livestock-husbandry.ts:1863` | source-verified |
| Observable | `get_herd_status` / observation publishes `housingCapacity` (or species cap) and grazing reserve view | `observe-views.ts` capacity computation | source-verified |
| Observable | **Gap:** no pre-purchase worst-siting guidance; `get_livestock_guide({species:'sheep'})` returns dairy-cow prerequisites | `livestockGuide` (`livestock.ts:30`) | source-verified (SH-01/SH-04) |
| Settled | Pasture forage value and pasture acres enter NAV/scoring (housing-grazing view) | `scoreFarmRun` | source-verified |
| Repeatable | Rotation/recovery loop (overgraze → ceiling drop → rest → recover) is a closed state machine | `grazing.ts` | source-verified |

## Trace

- **Best path:** `assign_pasture` → `establish_paddock` (starts rested 21 days) → `rotate_pasture` onto the paddock (gates rest/fence/water/capacity) → `graze_paddock` 1–7 days → rest the vacated paddock ≥21 days → `rotate_pasture` back. `shear_wool` before June–August keeps `shearReliefActive` true for 120 days, recovering 50% of heat intake loss (`SHEAR_HEAT_RECOVERY_SHARE`) and cutting flystrike habitat.
- **Worst path:** continuous grazing drives `residualCm` below 8, sets `overgrazed`, lowers `forageCeilingKgHa`, raises `parasiteLoad`; stocking above the sustainable AU/ha threshold applies `overstockingConditionPenalty` and `overstockingMortalityUplift` every tick; a wet lie (`PEN_CONDITION_GAIN_BANDS`) reduces gain and raises disease introduction.
- **Siting/heat disclosure gap:** the only pre-purchase payload is `get_livestock_guide`, whose `prerequisites` branch is dairy-cow text for every species except swine. `forecast` gives today's `tMaxC`/`tMinC` but no forward heat window, no paddock/rest guidance, and no warning that an unshorn flock is exposed to flystrike.

## Findings

- **SH-01 / SH-04 (Medium):** `get_livestock_guide` returns dairy-cow prerequisites (`6-40 dairy_cow head`, `milking_parlor`, bulk tank cooler) when asked for `sheep`. Fix in `livestock.ts#livestockGuide`: add a sheep prerequisites/siting branch.
- **No defect** in `HERD_HOUSING_CAPS` enforcement, paddock rest, overgrazing erosion or `shearReliefActive`.

## Required verification

A fixed-seed probe should confirm that `rotate_pasture` onto a paddock rested <21 days fails with `PASTURE_REST_REQUIRED`, that overgrazing lowers `forageCeilingKgHa`, and that an unshorn sheep flock in a hot spell takes a higher heat intake loss than a shorn one.

## Post-remediation status (2026-12-30)

SH-01 and SH-04 are implemented and verified in `tests/unit/entity-readiness/animals-sheep.test.ts`: `get_livestock_guide({species:'sheep'})` now returns sheep prerequisites (8-80 head, paddock rest, hay + sheep-mineral, `shear_wool`, water) and a `siting` block with the 80-head cap, 21-day rest, 8 cm residual and heat/flystrike exposure. The verdict changes to **Fully functional (technical support)** for this stage.
