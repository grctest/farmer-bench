# Stage 4 — Shared contention

Audit date: 2026-12-28. Seed: `npc-prairie-audit-2026-12-28`. Ruleset: `realism_v1`.
Opening: `standard`. Horizon: 365 days (1,460 ticks).

## Scope

`shareArenaCapacity` makes its contractor and elevator use genuinely scarce for
the agent, with a visible enabling alternative.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| Effective | NPC contractor share reduces the farm's quoted contractor capacity | `shareArenaCapacity` `src/farmbench/runner/competitors.ts:234-262`; `npcContractorSharePct` `src/farmbench/engine/competitor-arena.ts:81-95`; `contractorAdjustedRemainingPct` `src/farmbench/engine/contractor-capacity.ts:481-499` | source-verified | pass |
| Effective | Booking gate refuses over-capacity contractor orders | `contractorAvailableCrewDays` `contractor-capacity.ts:504-519`; `CAPACITY_EXCEEDED` `src/farmbench/tools/registry/machinery/hire-contractor.ts:398`; `contractorContext` `:166-183` | source-verified | pass |
| Effective | NPC elevator occupancy reduces the farm's daily elevator allowance | `elevatorSlots` `src/farmbench/engine/competitor-arena.ts:257-308`; `competitorElevatorQueueUnits` `:215-239` | source-verified | pass |
| Effective | Elevator booking gate refuses when NPC occupancy fills the band | `competitorQueueBuForDay` `src/farmbench/tools/registry/logistics.ts:305-334`; `receivingCapacityBu` `:142-151`; SLOT_FULL check `:735-746`; `ELEVATOR_DAILY_BU_CAP = 5000` `:120` | source-verified | pass |
| Observable | Arena queue is published to the agent | `remainingReceivingBu` `logistics.ts:160-176`; `elevatorSlotReport` (private) `src/farmbench/tools/registry/foundation.ts:1070`; `get_competitors` `advanced-systems.ts:3103-3165` | source-verified | pass |
| Observable | An enabling alternative is visible | `receivingDestinationCapacities` `logistics.ts:186`; non-shared receiving bands return `0` NPC queue (`competitorQueueBuForDay` `:312-317`) | source-verified | pass |
| Effective | Shared **basis** moves with NPC acreage | `clearSharedMarket` `src/farmbench/runner/competitors.ts:172-223` called only from `get_competitors` `advanced-systems.ts:3150` and `validity/competitors.ts:37` | source-verified | **advisory only** |
| Settled | Occupancy movements carry a NAV cost | `npcCapacityNavAdjustmentForArena` `competitor-arena.ts:48-59`; `npcCapacityNavAdjustmentCents` `src/farmbench/engine/scoring.ts:1367-1372`; applied at `scoreFarmRun` `:1439` | source-verified | pass |

## Complete trace

### Contractor contention (agent `contractorCapacityPct` base 100)

1. **Catalog row.** `npc-prairie.contractor_capacity_pct = 55`
   (`competitors.json:40`).
2. **Arena handler / engine mutation.**
   `shareArenaCapacity` (`runner/competitors.ts:234-262`) sums the roster:
   `npcContractorCapacityPct = 35 + 20 + 55 + 10 = 120`, and with a farm base of
   100 yields `farmContractorSharePct = 100 / 220 = 45.45%`.
   `npcContractorSharePct` (`competitor-arena.ts:81-95`) returns the same split
   (`54.55%`) for the booking gate.
3. **Gate.** `contractorContext` (`hire-contractor.ts:166-183`) passes
   `npcBookedSharePct` into `contractorAdjustedRemainingPct`
   (`contractor-capacity.ts:481-499`), which multiplies the published quote by
   `1 - npcShare/100 = 45.45%`. `contractorAvailableCrewDays`
   (`:504-519`) caps the weekly bookable crew-days; the hire gate returns
   `CAPACITY_EXCEEDED` (`hire-contractor.ts:398`).
4. **Observation.** `get_competitors` publishes `sharedCapacity`
   (`advanced-systems.ts:3103-3110`: `npcContractorCapacityPct`,
   `farmContractorSharePct`), and `contractorCapacity` rows carry
   `remainingCapacityPct` using the same authority (`:3185-3205`).
5. **Ledger/NAV effect.** None directly; the effect is the reduced capacity
   ceiling and the higher quote rate from `contractorQuotedRateCents`.

### Elevator contention

1. **Catalog row.** `npc-prairie` contributes 55% → `competitorBookedUnits`
   = `round(5000 * 0.55) = 2750` bu/day (`competitor-arena.ts:70-73`).
2. **Arena handler / engine mutation.** `elevatorSlots`
   (`competitor-arena.ts:257-308`) builds a rolling 7-day window of
   `capacityUnits = 5000`. `competitorElevatorQueueUnits` (`:215-239`) computes
   the pooled NPC occupancy as `min(5000 - floor(5000/(4+1)) = 4000, 6000) = 4000`
   (owner declared units are 1750 + 1000 + 2750 + 500 = 6000). So the farm's
   daily allowance on the shared elevator is `5000 - 4000 = 1000` bu (20%).
   With `npc-prairie` removed the pool would be `min(4000, 3250) = 3250` and
   the farm allowance 1750 bu — the 1,120-acre prairie row is a material share
   of the constraint.
3. **Gate.** `schedule_delivery` / `scheduleHaulBooking` (`logistics.ts:734-746`)
   reject when `booked + npcBooked + bushels > receivingCapacityBu` and return
   `SLOT_FULL` with `npcBookedBu`. `competitorQueueBuForDay` is keyed to the
   four shared-elevator receiving keys only (`spot_elevator`, `elevator`, ...);
   processor/co-op bands return `0`, so those destinations remain an enabling
   alternative (`logistics.ts:312-317`, `SHARED_ELEVATOR_RECEIVING_KEYS`
   `:299-304`).
4. **Observation.** `get_competitors` publishes `elevatorCapacityUnits`,
   `elevatorBookedUnits`, `bookedUnitsByOwner` and the 7 slot rows
   (`competitor-arena.ts:359-428`, spread at `advanced-systems.ts:3165`).
   `get_elevator_matrix` exposes per-destination free capacity via
   `receivingDestinationCapacities` (`logistics.ts:186`).
5. **Ledger/NAV effect.** `npcCapacityOccupancyRatio` (`:33-45`) is
   `(7 × 4000) / (7 × 5000) = 0.8`; `npcCapacityNavAdjustmentForArena`
   (`:48-59`) charges `round(0.8 × 20) = 16 bps` of terminal NAV (≈ -0.16%)
   via `npcCapacityNavAdjustmentCents` (`scoring.ts:1367`) inside
   `scoreFarmRun` (`:1439`). This is a bounded cost, not a lockout.

### Shared market basis (advisory)

`clearSharedMarket` (`runner/competitors.ts:172-223`) adds
`totalNpcSupplyBu = round(total_acres × 0.12) = round(2000 × 0.12) = 240 bu/day`
and derives `localBasisCents` from the combined supply:
`basisImpactPct = min(5, totalSupplyBu / 20_000)`, `localBasisCents = -round(basePriceCents × basisImpactPct / 100)`.
It returns `projection: true`. Its only callers are `get_competitors`
(`advanced-systems.ts:3150`) and `validity/competitors.ts:37`; the Night market
settlement does not read it. So the 1,120 acres move a **projected** shared
basis in the readout, not the settled price. See FP-02.

## Status

- Evidence classes: `source-verified` (implementation), `committed-artifact`
  (`tests/unit/entity-readiness/competitors-elevator-queue.test.ts`,
  `tests/unit/contractmarket-fixes-elevator-slots.test.ts`,
  `tests/standing-pricing.test.ts`: "every catalog competitor contests the
  shared elevator slots", `tests/authority-constants.test.ts`).
- Runtime probe: not performed.
- Outcome: **partially functional** — contractor and elevator contention are
  live, observable and bounded with an enabling alternative; the shared-basis
  movement is advisory only.
