# 02 — Alternatives: is `elevatorBuyerAlternatives` live and net-revenue ordered?

## Verdict

**Works.** `elevatorBuyerAlternatives` has a live caller (`rankHaulDestinations`) and sorts strictly by `netRevenueCents`, not headline price. Every candidate buyer shares the same `marketQuoteCentsPerBu`, so the differences are premium/basis minus drying, transport and queue-idle cost. One published helper, `selectElevatorBuyer`, has **no live caller**.

- Evidence class: `runtime-probed` (`run/probe-matrix.out.json`, `run/probe-competitor.out.json`); `source-verified` for the caller chain.

## Caller chain

- `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` (line 574) is called by:
  - `src/farmbench/tools/registry/logistics.ts:570` inside `rankHaulDestinations` (the live ranking used by `get_elevator_matrix`, `haul_load`, `sell_spot` and `settle_elevator`).
  - `src/farmbench/engine/elevator.ts#selectElevatorBuyer` (line 658), which itself has **no live caller** (`rg selectElevatorBuyer src/` → only `public/engine-market.ts`, `public/engine.ts` and unit tests). The docs in `lat.md/marketing-channels.md` name `selectElevatorBuyer` as the chooser, but the production path bypasses it and calls `elevatorBuyerAlternatives(...)[0]` through `rankHaulDestinations`.
- `elevatorBuyerAlternatives` computes, per buyer, `grossRevenue + basis + premium − drying − transport − queueIdle`, then:
  ```ts
  return offers.sort(
    (left, right) =>
      right.netRevenueCents - left.netRevenueCents ||
      left.queueWaitHours - right.queueWaitHours ||
      compareCodeUnits(left.buyerId, right.buyerId),
  );
  ```
  (`src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives`)

## Runtime evidence

`probe-matrix.out.json` (1,000 bu corn, 14% moisture, day 200): only `coop_contract` (2% premium) and `spot_elevator` are eligible; both carry the same `marketQuoteCentsPerBu: 460`, but `coop_contract` wins on 9c/bu premium minus 1,554c transport vs 6,660c (net 467,446 vs 453,340). `sortedByNet: true`.

`probe-competitor.out.json` (500 bu corn): `direct_csa` (22% premium, 101c/bu) ranks first at 278,280c, then `coop_contract` 233,723c, then `spot_elevator` 226,670c — again ordering on net, not headline price (all share the same market quote).

## Notes / costs

- `elevatorBuyerAlternatives` uses `buyer.moistureDiscountCentsPerPoint` only for the reported `discountCents`; it explicitly does not subtract it from `netRevenueCents` (comment at `elevator.ts:607`). That matches settlement, which does not charge that field, but it does mean the ranked `discountCents` is informational.
- Drying cost is `elevator.moistureDisposition` + `elevatorDryingFeeCents`, driven by the catalog gate/rate.
- Freight is `distanceKm × PROVISIONAL_FREIGHT_CENTS_PER_KM (185) × truckLoads`, where loads come from `truckLoadsForBushels`.
- Queue idle is `queueIdleCostCents(throughput.queueWaitHours)` at 4,500c/hour.

## Fix

- Either call `selectElevatorBuyer` from `rankHaulDestinations` (using its result as the first offer), or delete the doc claim that it is the chooser and mark it a tested-only helper. A doc-named engine helper with no live caller is a maintenance trap.
- Consider excluding `discountCents` from the public `get_elevator_matrix` row (or labelling it `reportedOnly`) so an agent cannot think it is already deducted.
