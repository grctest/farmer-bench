# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (source-verified)

- **Cash.** Freight posts at `haul_load` (`marketing` debit / `cash` credit, `src/farmbench/tools/registry/logistics.ts:1238-1254`), the handling fee posts at haul completion (`src/farmbench/engine/crop-haul.ts:563-572`), the settlement posts through `sellSpotLot` plus dockage/queue entries (`logistics.ts:1904-1966`), and a missed window posts 8 c/bu (`src/farmbench/engine/market-system.ts:1003-1019`, `:1079-1085`).
- **NAV.** Cash and inventory feed `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`; `lat.md/scoring.md`, `NAV and outcomes`). Freight and handling are real expenses; the settlement converts the lot at or below book value, so NAV does not rise from the sale itself.
- **Buyer standing.** The miss path writes `counterpartyStanding` and the sale path writes reputation (`market-system.ts:1125-1132`; `logistics.ts:1945`; `src/farmbench/engine/reputation.ts:264-271`), both readable and priced (see [stage-07-standing.md](stage-07-standing.md)).
- **Season reachability.** The starting fleet includes a haul-capable grain truck (`src/farmbench/catalog/data/equipment.json`, `starting_fleet`: `grain_truck_25t`), the receiving slots are morning/afternoon for `spot_elevator` (`src/farmbench/catalog/data/markets/markets.json`), and `schedule_delivery`/`haul_load`/`settle_elevator` are all registered with no state prerequisite (`logistics.ts:1303-1420`; `src/farmbench/tools/registry.ts:167`). A 365-day season can reach the loop.

## What is broken or missing for an agent

### G31-10 - No 365-day evidence for the slot/queue/miss loop

- The checked-in 365-day reference baseline (`docs/reference/scripted-year-baseline.json`, `driver: scripted_farm_year`, `days: 365`, `scenarioSeed: 1`) records no assertion for the daily slot cap, the queue deferred branch or a missed-window standing change. Its crop sales use `sell_spot` with `scheduleHaul: true` (`src/farmbench/runner/scripted.ts:829-834`); the sales mechanic scenarios contain no haul-booking scenario, and the elevator settlement scenario is a synthetic lot already in elevator storage (`scripted.ts:1199-1201`).
- The unit coverage is synthetic or single-call: `tests/unit/contractmarket-fixes-elevator-slots.test.ts` (booking visible, `SLOT_FULL`, reservation survives refresh) and `tests/unit/sales-tails-delivery.test.ts` (Night miss posts 800 c once, on-time no charge). Neither runs a season.
- This batch forbids running a probe or the test suite, so whether the loop lands value over a full year is **not re-probed**. It is argued from source, not measured.

## What a fixed-seed probe would have to show (not run here)

1. In a 365-day `--seed 1` run, book a same-day delivery, haul it, and settle it; assert the receipt, the cash delta and the NAV delta.
2. Deliberately overbook one day and assert `SLOT_FULL` with `nextAvailableDay`.
3. Leave one booking unhauled past its due day and assert exactly one cash penalty, one standing drop under a named key, and the notice.
4. Read the same remaining-capacity number from the matrix, observation and `get_elevator_slots`, and assert it equals the booking gate's allowance.
5. Force a full queue and assert either a charged wait or a consistent deferral at haul and settle.

## How to fix

- Add the above as a scripted 365-day sales scenario with a persisted reference artifact.
- Resolve the capacity readout, standing key and queue-cost inconsistencies (G31-01, G31-03, G31-05).

## Evidence

- Source symbols: `sellSpotLot`, `computeNav`, `applyDeliveryWindowMisses`, `schedule_delivery`, `haul_load`.
- Checked-in artifact: `docs/reference/scripted-year-baseline.json` (`scenarioSeed: 1`, 365 days). Not re-generated.
- No dispatcher probe, full test suite or live model provider was run (batch rules); runtime behaviour is **not re-probed**.
