# Stage 3: Public view versus real elevator slots

Check that published capacity and the actual reduction of bookable elevator slots agree for this entity.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`publicCompetitorRows:233-237` and `competitorArenaSummary:245-285` feed `get_competitors` and `get_shared_market`. `logistics.ts#competitorQueueBuForDay:282-290` sums `slot.bookedUnits` for the matching day; it is consumed by receiving-cost math at `:561-573` and by `SLOT_FULL` refusals at `:643-655` and `:1233-1262` (with `npcBookedBu` and `nextAvailableDay`). However `elevatorSlots:110-113,134` books only `catalog.competitors[0]` and names it as `ownerId`. This row is not the first entry for orchard/prairie/willow.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `advanced-systems.ts:2038-2039`, `foundation.ts:681,727` | Summary and rows published by two tools | source-verified |
| Reachable | `logistics.ts:561,643,1233` | NPC occupancy read by queue cost and write refusals | source-verified |
| Executed | `competitorQueueBuForDay:282-290` | Real booked units reduce available capacity | source-verified |
| Effective | `elevatorSlots:110-113` | Only first catalog row supplies booked units | source-verified |
| Observable | `SLOT_FULL` payload `npcBookedBu`/`nextAvailableDay` | Refusal is specific and non-destructive | source-verified |
| Settled | `withFarmSlotReservation:299-320` | Farm reservations mirror into the same slots | source-verified |
| Repeatable | `elevatorSlots` prior-slot lookup (`:123-133`) | Reservations survive daily refresh | source-verified |

## Stage verdict

**Partially functional.** Physical slots are real but single-owner; see occupancy finding.
