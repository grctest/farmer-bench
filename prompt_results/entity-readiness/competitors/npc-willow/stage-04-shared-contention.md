# Stage 4 — Shared contention

## Scope

`clearSharedMarket` and `shareArenaCapacity` apply its small but nonzero pressure to the agent's
arena.

## Status

**Partially functional.** The contractor-capacity channel is live and `npc-willow` contributes a
small, real share. The two other channels are weaker than the prompt assumes: its own 500 elevator
booked units are absorbed by the pooled cap (zero marginal booked units), and the claimed
apiary/pollination contention does not exist because the row is crop-only. One live read surface
(`get_shared_market.contractorCapacity`) also drops the arena share.

## Evidence matrix

| Gate | Result | Symbol / evidence | Class |
|---|---|---|---|
| `shareArenaCapacity` live on tool path | pass (limited) | called in `get_competitors` (`advanced-systems.ts:3103–3107`), not in a settlement; only this tool + validity re-export | source-verified |
| `clearSharedMarket` live on tool path | pass (projection only) | called in `get_competitors` (`advanced-systems.ts:3150–3155`); returns `projection: true` (`runner/competitors.ts:163`, `:214`), never mutates `state.market` | source-verified |
| Contractor pressure at the booking gate | pass | `npcContractorSharePct` (`competitor-arena.ts:81–94`) → `contractorContext` (`hire-contractor.ts:179`) → `contractorAdjustedRemainingPct` in `get_contractor_market`, `get_contractor_rate`, `get_competitors`, `hire_contractor`, observation | source-verified + committed-artifact ("the arena share lowers capacity below the empty-arena quote") |
| Firm-specific marginal share | pass | NPC total = 35+20+55+10 = 120; farm base 100 ⇒ `npcContractorSharePct` = 54.55% (3-row 52.38%). `npc-willow` contributes 10/220 = 4.55 pp directly, and ~2.17 pp marginally | source-verified (arithmetic) |
| Elevator contention real | partial | pooled `bookedUnits` = `min(5000 − floor(5000/5), 35%+20%+55%+10% of 5000)` = `min(4000, 6000)` = **4000**; without `npc-willow` it is `min(3750, 5500)` = 3750. The +250 units come from the farm-reserve divisor shrinking, not from its 500 booked units | source-verified (arithmetic) |
| Per-owner contribution visible | pass | `elevatorSlots`/`competitorArenaSummary` publish `bookedUnitsByOwner` with `npc-willow: 500 units, 5.0% share`; observation `bookedUnitsByOwner` and slot `owners` include it | source-verified |
| Shared-market supply pressure | weak | `0.12 bu/ac/day × 2000 ac = 240 bu`; `npc-willow` = 60 × 0.12 = 7.2 bu (≈3%); `basisImpactPct = min(5, totalSupply/10000 × 0.5)` ≈ 0.012% — effectively negligible, and projection-only | source-verified (arithmetic) |
| Apiary/pollination contention | **absent** | `src/farmbench/engine/apiary*.ts` and the apiary tick have no competitor input; the beekeeper is `neighbour-apiary` (`neighbours.json:29–37`), not the competitor | source-verified |
| Same capacity number on every surface | **fail** | `get_shared_market` top-level `contractorCapacity` map (`foundation.ts:1017–1038`) omits `npcBookedSharePct`, while its own `contractor.weeks` (same function, `:990–1015`) and `get_competitors` include it | source-verified |
| Farm bookings mirrored into the slot | pass | `advanceCompetitorArenaOneDay` rebuilds `farmBookedBySlot` from `state.scheduled` deliveries (`competitor-arena.ts:515–524`) and clamps into `farmBookedUnits` (`:301–304`) | source-verified + committed-artifact ("100 bu scheduled… mirrors the farm reservation") |
| Observation exposes arena pressure | partial | observation publishes `npcContractorCapacityPct` aggregate (`observe-views.ts:8523`) and elevator owners (`:2845+`), but the per-week contractor rows omit the NPC share (`:8133`, `:8220–…`) | source-verified |

## Complete trace

1. **Creation:** the arena opens with four rows and seven rolling `elevatorSlots`.
2. **Tick:** `advanceCompetitorArenaOneDay` recomputes slots from the catalog each day and mirrors
   the farm's `scheduled` deliveries into `farmBookedUnits`; it does not change market prices.
3. **Contention at the agent's booking gate:** `hire_contractor` / `get_contractor_market` /
   `get_competitors` build `contractorContext(state, service, week)` which calls
   `npcContractorSharePct(state.competitors, state.contractorCapacityPct)`; the resulting
   `npcBookedSharePct` scales `contractorAdjustedRemainingPct` (and therefore the quoted rate and
   available crew-days). This is the only channel where `npc-willow`'s row has a real marginal
   effect on agent economics.
4. **Elevator contention at `schedule_delivery`:** `competitorQueueBuForDay` /
   `competitorQueueBuForAbsoluteDay` (`competitor-arena.ts:242`) return the pooled queue (4000),
   independent of day; slot-full refusals use it (`logistics.ts:325`).
5. **Shared market clearing:** `get_competitors` calls `clearSharedMarket` with the arena, a
   base price from the first bushel lot, total bushel inventory, and total elevator capacity. It is
   a labelled read-only projection; nothing consumes its `priceCents` for settlement.
6. **Reporting:** `relativeNavRanking` (stage 5) applies the occupancy NAV adjustment.

## Quantitative effect of `npc-willow`

| Lever | With row | Without row | Marginal |
|---|---|---|---|
| NPC contractor share (`npcContractorSharePct`, base 100) | 54.55% | 52.38% | +2.17 pp |
| `npc-willow` booked elevator units | 500 of 6000 owner demand | — | 0 pooled (cap 4000) |
| Pooled elevator occupancy ratio | 0.80 | 0.75 | +0.05 (from reserve divisor, not its units) |
| Arena NAV adjustment at 80% occupancy | −16 bps NAV | −15 bps NAV | −1 bp (−0.01% NAV) |
| Shared-market NPC supply | 240 bu (arena) | 232.8 bu | +7.2 bu (≈0.03% of supply) |

## Defects

- **F-01 High** — a live contractor read surface (`get_shared_market.contractorCapacity`) ignores
  the arena share; the booking gate and `get_competitors` do not.
- **F-03 Medium** — the pooled elevator cap absorbs `npc-willow`'s own 500 booked units.
- **F-04 Medium** — the apiary/pollination contention premise has no implementation for a crop-only
  competitor.
