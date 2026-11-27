# Stage 3 — Public view versus real slots (`npc-hansen`)

**Frame:** seed `farmbench`, ruleset `standard`, 365-day horizon. Source-only; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Class | Result |
|---|---|---|---|
| `publicCompetitorRows` discloses capacity | `competitor-arena.ts#publicCompetitorRows:232-237`; `tools/registry/advanced-systems.ts#competitorsTool:1882-1886` | source-verified | Present |
| `competitorQueueBuForDay` removes bookable slots | `tools/registry/logistics.ts#competitorQueueBuForDay:281-290`; callers `472,561,643,1233` | source-verified | Present |
| No double-booking | `logistics.ts:645-655` (`SLOT_FULL`), `1235-1255` (nextAvailableDay scan); `elevator.ts#elevatorQueueAfterLoad:1214-1220` | source-verified | Present |
| npc-hansen specifically prices the slot | `competitor-arena.ts#elevatorSlots:110-135` uses `catalog.competitors[0]` | source-verified | Yes (npc-hansen is first) |

## Complete trace

- **Exposed:** `get_competitors` spreads `competitorArenaSummary` (shared market id, competitor count, total acres, summed labour, summed capacity pct, `contractorSource`, elevator capacity/booked units) and `competitors: publicCompetitorRows(...)` (`advanced-systems.ts:1882-1886`). `get_shared_market` uses the same summary discriminator.
- **Executed:** `competitorBookedUnits` (`competitor-arena.ts:27-33`) converts 35% of `ELEVATOR_DAILY_CAPACITY_UNITS = 5_000` into 1,750 bu/day booked for the shared slot. `elevatorSlots` writes that as `bookedUnits` for the seven rolling days and preserves `farmBookedUnits` from prior slots (`104-137`). `withFarmSlotReservation` (`logistics.ts:299-320`) mirrors farm deliveries into the same slot id.
- **Effective:** delivery/sale handlers subtract NPC occupancy: `booked + npcBooked + bushels > capacityBu` returns `SLOT_FULL` with `npcBookedBu` disclosed (`logistics.ts:645-655,1235-1255`), and the queue idle cost uses `npcBookedBu` (`561-573`). Buyer terms lengthen with NPC occupancy (`483-485`). This is a real constraint, not a decorative list.
- **No double-booking:** the slot reservation is capped at `capacityUnits` (`logistics.ts:312-314`), the slot id is stable across refresh (`competitor-arena.ts:118-135`), and `elevatorQueueAfterLoad` consumes both farm and NPC bookings once (`elevator.ts:1214-1220`). No path credits a delivery twice was found.
- **Scope caveat (Low/Medium):** `elevatorSlots` uses only `catalog.competitors[0]` for `bookedUnits` and `ownerId` (`competitor-arena.ts:110-113,134`), while `competitorArenaSummary.npcContractorCapacityPct` sums all four competitors (`272-274`). For this entity that means npc-hansen alone supplies slot occupancy; the other NPC capacity declarations are absent from the physical slots. This is favourable to the audited entity but makes the "shared arena" framing partial (NH-02).

## Verdict

**Partially functional.** Public disclosure and real slot removal are source-verified, with specific `SLOT_FULL` handling; the shared arena's physical occupancy is derived from the first competitor only.
