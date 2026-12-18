# Stage 3 — Contention

**Question.** When NPC units are booked, do the agent's contractor hours and
elevator queue visibly shrink, and does the shared basis move?

**Verdict: PARTIAL.** Elevator contention is enforced in the delivery gate;
contractor contention is **published but not applied** (F109-01), and the shared
basis moves only in a read-only projection (F109-03).

## Evidence matrix

| Gate | Status | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | **Pass** | `get_competitors` publishes `sharedCapacity`, `sharedMarketClearing`, `contractorCapacity[].remainingCapacityPct` scaled by `contractorSharePct/100` (`advanced-systems.ts#competitorsTool` 2979–3067); `get_shared_market` publishes `contractorSource:'npc_arena'` and arena summary (`foundation.ts#sharedMarketReport` 915–1012). | source-verified |
| Reachable | **Pass** | `shareArenaCapacity` is called at `advanced-systems.ts:2979`; `clearSharedMarket` at `:3001`; both operate on the persisted arena reconstructed at 2955–2978. | source-verified |
| Executed — elevator queue shrinks | **Pass** | `logistics.ts#competitorQueueBuForDay` (283–291) sums slot `bookedUnits`; consumed in `schedule_delivery` (677–692, `SLOT_FULL` when `booked + npcBooked + bushels > capacityBu`), `unifiedReceivingQueue` (560–571), `rankHaulDestinations`/`elevatorBuyerAlternatives` (469–517) and the 1347–1391 delivery paths. `withFarmSlotReservation` (300–321) mirrors the farm booking back onto the slot. | source-verified |
| Executed — contractor capacity shrinks | **FAIL** | `shareArenaCapacity` has exactly **one** production caller (`advanced-systems.ts:2979`) and affects only the displayed `remainingCapacityPct` (3049–3055). The real booking authority `engine/contractor-capacity.ts#bookContractor` (363–436) has no arena input; it derives `availableCrewDays` from `contractorWeekQuote(seed, service, weekIndex, yearIndex)` and the farm's own `bookedCrewDaysForWeek` (389–401). Its call sites `tools/registry/machinery/hire-contractor.ts#hireContractorTool` (716–725) and `engine/custom-job-market.ts` (154) pass no NPC share. | source-verified |
| Effective — shared basis moves | **FAIL** | `runner/competitors.ts#clearSharedMarket` (162–205) computes `localBasisCents` and `priceCents`, but its only caller is `advanced-systems.ts:3001`, which publishes them in `get_competitors.sharedMarketClearing`. No settlement path consumes it. Buyer basis is standing-based only (`logistics.ts#deriveBuyerTerms` 355–384: `(score-70)*BUYER_BASIS_CENTS_PER_STANDING_POINT`). | source-verified |
| Observable / recoverable | **Partial** | Arena summary and occupancies are visible (`observe-views.ts:1941–1969`, `observe-alerts.ts:3268–3282`), but `get_shared_market`'s per-service capacity is unscaled while `get_competitors`' is scaled — the two tools disagree for the same week; the hire-contractor refusal notice points to `get_contractor_market`, not the arena (`hire-contractor.ts:726–732`). | source-verified |
| Settled / durable | **Pass (arena side)** | `farmBookedUnits` and NPC `bookedUnits` persist in `CompetitorArenaState.elevatorSlots` and are re-clamped on each refresh (`competitor-arena.ts:143–146`); see finding F109-06 for the missing release path. | source-verified |

## Arithmetic (source-derived, seed-independent)

| Quantity | Derivation | Value |
| --- | --- | --- |
| Catalog contractor shares | 35 + 20 + 55 + 10 (`catalog/data/competitors/competitors.json`) | 120 |
| Per-definition booked units | `round(5000 × pct/100)` — Hansen 1750, Orchard 1000, Prairie 2750, Willow 500 | 6000 total |
| Slot `bookedUnits` | `min(5000, 6000)` on each of 7 slots, regenerated every day | **5000 / 5000 (100 % full)** |
| `competitorArenaSummary` | `elevatorCapacityUnits = 7×5000 = 35000`; `elevatorBookedUnits = 7×5000 = 35000` | occupancy 100 % |
| Published farm contractor share | `100/(100+120) = 45.45 %` (base defaults to `state.contractorCapacityPct ?? 100`) | 45.45 % |
| Applied farm contractor share at booking | `bookContractor` ignores arena → **100 %** | mismatch |

This arithmetic proves the published contractor share cannot be the applied one;
it does **not** prove a dispatcher path succeeds (no runtime probe was run).

## Complete operational trace

| Element | Detail | Class |
| --- | --- | --- |
| Public tool / action | `get_competitors` (arena + shared-capacity + clearing readout), `get_shared_market` (per-service contractor weeks), `get_elevator_slots`, `get_elevator_matrix`, `hire_contractor`, `schedule_delivery`, `haul_load`, `sell_spot` (booking gate). | source-verified |
| Exact schema / registration / availability | `get_competitors`: `advanced-systems.ts:2937–2947`, `phase:'*'`, `readOnly:true`, fallback schema. `get_shared_market`: `foundation.ts:211–240`, explicit `service` enum schema. `get_elevator_matrix`: `logistics.ts#getElevatorMatrix` (789–799), **no declared `inputSchema`** → fallback keys `dest`/`destination`/`lotId`/`lot_id`/`productId`/`product_id`/`quantityBu`/`quantity_bu` from `tools/input-schema-fallbacks.json`, canonicalised in `registry.ts#TOOL_REGISTRY`; `phase:'*'`, `readOnly:true`. `hire_contractor` is additionally gated by `registry.ts#availableToolsForState` (1071–1073): hidden when `!externalLaborAllowed(state)`. All are agent-admitted (`registry.ts#isAgentAdmitted` 962–964). | source-verified |
| Handler | `advanced-systems.ts#competitorsTool` 2947–3070; `foundation.ts#sharedMarketReport` 915–1012; `logistics.ts#getElevatorMatrixTool.invoke` 799–935; `logistics.ts#scheduleDeliveryTool` 676–735; `hire-contractor.ts` 714–744. | source-verified |
| Engine mutation | Elevator: `withFarmSlotReservation` increments `slot.farmBookedUnits` (300–321). Contractor: `bookContractor` creates a lock via `hire_contractor`/work-order path but takes no arena input (`contractor-capacity.ts:401–417`). Basis: none — `clearSharedMarket` is pure. | source-verified |
| Scheduler / Night caller | Arena tick at `tick.ts#CANONICAL_SYSTEM_ORDER` index 12; contention gates are invoked synchronously by tool handlers, not by Night work. | source-verified |
| Persisted state & invariants | `state.competitors.elevatorSlots` with `0 ≤ bookedUnits ≤ capacityUnits` and `farmBookedUnits ≤ capacityUnits` (`invariants-advanced-systems.ts:724–743`). Contractor bookings persist in `state.scheduled` (`contractor_booking` items) and are counted by `bookedCrewDaysForWeek` in both tools. | source-verified |
| Observation / alert | `get_competitors.sharedMarketClearing` (basis, queue, allocation); `get_elevator_slots` (`availableUnits`); `observe-alerts.ts` full-slot alerts (`get_elevator_slots` enabling tool); `get_elevator_matrix` `npcBookedBu`/`queuedBu`/`queueIdleCostCents`. | source-verified |
| Ledger / NAV settlement | Elevator settlement uses `logistics.ts#buildSettlementTicket` with `queueCostCents` from `unifiedReceivingQueue` (873–881), so NPC occupancy does affect the *idle-cost* line, but `clearSharedMarket.localBasisCents` never reaches the per-bushel price. Contractor booking locks a rate from the seeded regional quote only. `scoreFarmRun` applies `-bps` of occupancy-based NAV adjustment (`scoring.ts:1250–1266, 1317–1338`). | source-verified |
| Exact source symbols | `runner/competitors.ts#shareArenaCapacity` (223–257), `#clearSharedMarket` (162–205); `engine/contractor-capacity.ts#bookContractor` (363–436); `tools/registry/logistics.ts#competitorQueueBuForDay` (283–291), `#withFarmSlotReservation` (300–321), `#unifiedReceivingQueue` (548–572), `#deriveBuyerTerms` (355–384); `tools/registry/advanced-systems.ts:2979–3007, 3042–3067`; `tools/registry/foundation.ts#sharedMarketReport` (915–1012); `engine/scoring.ts#npcCapacityNavAdjustmentCents` (1250–1266), `#scoreFarmRun` (1291–1338). | source-verified |

## Findings carried to `findings-and-fixes.md`

- **F109-01 / NPC-01 (High)** — contractor contention published but not applied.
- **F109-03 (Medium)** — shared basis not applied to any settlement price.
- **F109-04 (Low)** — `state.contractorCapacityPct` has no writer, so the published 45.45 % derives from a fallback constant.
- **F109-05 (Medium)** — 100 % permanent saturation makes contention static.
- **F109-06 (Low)** — farm slot mirror never released.
