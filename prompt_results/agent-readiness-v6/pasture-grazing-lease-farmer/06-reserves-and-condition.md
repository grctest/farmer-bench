# Stage 6 — Reserves and condition

**Persona:** grass renter.
**Evidence parameters:** seed `3` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified; no runtime probe.

## Scope

Verify grazed feed reaches feed sufficiency, reserve cover, condition and
product outcomes where relevant, and that winter stored-forage fallback works
without double-counting pasture intake. Confirm the current owner/behaviour of
the named reserve helpers.

## Tool surface and schema

Reserve/condition state is read through `get_herd_status` (foundation.ts:137,
hand-written schema `herd_id`/`detail`/`cursor`/`limit`) and fed by
`manage_livestock` feed/water actions and `manage_pasture`/`assign_pasture`
(pasture). There is no `set_condition` action: condition and cover days are
state-derived. **Source-verified.**

## Trace

| Gate | Evidence | Class | Result |
| --- | --- | --- | --- |
| Exposed | Read tools and livestock mutation tools registered as before; no reserve label tool | source-verified | Pass |
| Reachable | `pastureIntake` runs inside `advanceHerdForTick` for ruminant species (`beef_cow_calf`, `feedlot`, `sheep`, `dairy_cow`) | source-verified | Pass with PG-01 |
| Executed | `herdSufficiency` combines `pastureFeedKgPerHead` with `reserveIntakePerHead = min(usableReserve, max(0, need − pasture) × head)/head`; `settleMortality` applies feed/water shortfalls; `conditionDrift` and `reserveCoverageDays` are folded through `updateLivestock`/`finalizeHerdTick` | source-verified | Pass |
| Effective | `updateLivestock` scales product output once by the lower of feed and water sufficiency; condition and mortality move with adequacy; winter top-up covers only the ration left after pasture and existing reserves, and unconsumed top-ups stay in reserve | source-verified | Pass |
| Observable / recoverable | `get_herd_status` publishes cover days, BCS trend, feed/water reserves, frozen waterers and care-due reasons; `reserveQualityReport` emits low-quality/frozen/<1-day-cover alerts with enabling tools | source-verified | Pass |
| Settled / durable | Only consumed stored feed is charged (`topUpWinterReserve` debits inventory by taken quantity and value); `creditGrazedIntake` caps credited value at `NOMINAL_FEED_VALUE_CENTS_PER_KG` | source-verified | Pass |
| Repeatable / economical | Same state → same sufficiency; no double count because reserves are asked only for the shortfall after pasture | source-verified | Pass |

## Evidence matrix

| Material claim | Exact source symbol | Class |
| --- | --- | --- |
| Pasture feed drawn into the ration | `engine/livestock-tick-helpers.ts#pastureIntake` 129–168; live call `engine/livestock-tick.ts:1311–1318` | source-verified |
| Sufficiency combines pasture + reserve shortfall only | `engine/livestock-tick-helpers.ts#herdSufficiency` 335–353 (`reserveIntakePerHead` uses `need − pasture`) | source-verified |
| Single production scaling by lower sufficiency | `engine/livestock.ts#updateLivestock` with `herdSufficiency` (`livestock-tick-helpers.ts#herdSufficiency` 259–384) | source-verified |
| Winter stored-forage fallback | `engine/livestock-tick.ts#topUpWinterReserve` call 1357–1401; `winterRationForHousing` | source-verified |
| Coverage days / sentinel | `engine/livestock-reserves.ts#reserveCoverageDays` 272–291, `#UNBOUNDED_DAYS_SENTINEL` (999) | source-verified |
| Condition drift | `engine/livestock-reserves.ts#conditionDrift` 136–179; live caller `engine/livestock.ts:305` | source-verified |
| Named sequential-share symbol is a deprecated alias | `engine/livestock-reserves.ts#allocateSequentialShares` 575 = `allocateProportionalShares` (540); live caller at 706 | source-verified |
| Mortality settlement | `engine/livestock-tick-helpers.ts#settleMortality` 387+; `engine/livestock-tick.ts#advanceHerdForTick` 727 | source-verified |
| Grazed feed value cap | `engine/housing.ts#creditGrazedIntake` 612–637 | source-verified |
| Cover fraction (erosion/runoff advisory) | `engine/soil.ts#coverFractionForField` 1383–1391; caller `agronomy-field-weather.ts:300`, `tools/registry/observability.ts:2552` | source-verified |

`allocateSequentialShares` at `livestock-reserves.ts:575` is
`export const allocateSequentialShares = allocateProportionalShares;` with a
`@deprecated` comment (573). A caller search over `src/farmbench` found no live
caller of the alias; the tick uses `allocateProportionalShares` directly at line
706, matching `lat.md/nutrient-herd-detail.md#Reserves and mortality` and
`lat.md/livestock-systems.md#Nutrition and growth`. This is a naming lead, not a
defect: the proportional behaviour is the live one and no agent-visible verb
depends on the alias. No finding is raised.

`coverFractionForField` (`engine/soil.ts#coverFractionForField`) is an
erosion/runoff advisory input (`runoffForField` 1394–1427, `agronomy-field-weather.ts:300`,
`observability.ts:2552`); it reads crop stand/residue, not `pastureAcres` or
`forageKgHa`, and does not settle grazing. Out of scope for a defect.

No findings unique to this stage. Note that PG-01 (stage 5) also changes which
fields' forage is available to a herd, so it propagates here; it is not
duplicated as a separate finding.
