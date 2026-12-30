# 04 — Competitor occupancy: does a rival filling capacity change the queue or price?

## Verdict

**Broken / not wired for dynamic rivals.** `createCompetitorSystem` is live, but it advances only competitor NAV and cash. Occupancy is a static function of catalog `contractor_capacity_pct`, capped at 4,000 bu for the shared elevator, and is independent of calendar day. Advancing a day or setting every rival to 100% changes neither the NPC queue nor any buyer's quoted basis, premium or price. Occupancy can move the shared elevator's remaining capacity and (only when total queue exceeds 5,000 bu) queue-idle cost.

- Evidence class: `runtime-probed` (`run/probe-competitor.out.json`, `run/probe-queue.out.json`); `source-verified` for the caller chain.

## Caller chain

- `createCompetitorSystem` (`src/farmbench/engine/competitor-arena.ts:331`) is wired into the tick by `src/farmbench/runner/dispatcher.ts:466` and `src/farmbench/engine/facade.ts:317`.
- Its tick calls `advanceCompetitorArenaState` → `advanceCompetitorArenaOneDay`, which maps competitors and updates `navCents`, `cashCents`, `lastActionDay`, and refreshes `elevatorSlots` with the **same** `bookedUnits` from `competitorElevatorQueueUnits` (`competitor-arena.ts:215`).
- `competitorQueueBuForAbsoluteDay` (`competitor-arena.ts:242`) ignores its `absoluteDay` argument:
  ```ts
  export function competitorQueueBuForAbsoluteDay(arena, absoluteDay) {
    void absoluteDay;
    return competitorElevatorQueueUnits(arena?.competitors ?? []);
  }
  ```
- `competitorElevatorQueueUnits` reads `contractorCapacityPct` from the catalog (`35/20/55/10` for the four seed-1 rivals), sums 120% of 5,000, then caps at `5,000 − farmReserve(1,000) = 4,000`.

## Runtime evidence

`probe-competitor.out.json` (500 bu corn, day 200):

| Scenario | `npcBookedBu` | `queuedBu` | top buyer | top `netRevenueCents` |
|---|---|---|---|---|
| baseline | 4000 | 3500 | `direct_csa` | 278,280 |
| after `advanceCompetitorArenaState` one day | 4000 | 3500 | `direct_csa` | 278,280 |
| every rival `contractorCapacityPct: 100` | 4000 | 3500 | `direct_csa` | 278,280 |
| every rival `contractorCapacityPct: 0` | 0 | 0 | `direct_csa` | 278,280 |

Per-buyer `premiumCentsPerBu` and `basisCentsPerBu` are byte-identical across all four scenarios. The only change is `remainingCapacityBu` for `spot_elevator`: 1,000 at 4,000 NPC vs 5,000 when NPC = 0 (`remainingReceivingBu`, `logistics.ts:160`, subtracts the dest-scoped NPC queue).

Occupancy does affect the queue inside the ranking once the queue is oversubscribed (see `05-queue-interaction.md`): a 5,000 bu farm booking to `coop_contract` yields `queueWaitHours: 6.486` with NPC = 4,000 vs `0` with NPC = 0, dropping coop's ranked net from 233,723 to 204,536. That queue effect is the **only** channel through which a rival touches buyer economics; it never touches the quoted basis or headline/premium price.

## Why "a rival fills capacity" cannot happen today

There is no public tool or tick path that changes `contractorCapacityPct` or a competitor's booked units. `get_competitors` (`advanced-systems.ts:3061`) is read-only; `competitorArenaSummary` reports the static shares. The season tick only compounds NAV/cash (`advanceCompetitorDayEconomics`), and `npcCapacityNavAdjustmentForArena` uses the static slot occupancy for NAV. So a rival cannot "fill" or "empty" a slot during a season.

## Fix

- Wire competitor activity into occupancy: in `advanceCompetitorArenaOneDay`, let rivals' seeded actions vary `bookedUnits` (or `contractorCapacityPct`) within a bounded band per day, and have `competitorQueueBuForAbsoluteDay` read the persisted `elevatorSlots` row for that absolute day instead of ignoring the day.
- If the static-occupancy model is intentional, correct `lat.md/events-markets.md` and the prompt-facing docs to say occupancy is a catalog constant (not a behaviour a rival can change) and remove `void absoluteDay` in `competitorQueueBuForAbsoluteDay`.
- If occupancy is meant to move the quoted basis too, fold an occupancy/basis term into `deriveBuyerTerms` (currently it only reads `counterpartyStanding`).
