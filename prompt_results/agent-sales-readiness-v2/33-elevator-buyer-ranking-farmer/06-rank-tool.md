# 06 — Rank tool: is `rankHaulDestinations` exposed, reachable and actually used?

## Verdict

**Yes, with caveats.** `get_elevator_matrix` is registered, read-only, reachable through the dispatcher, and is a thin wrapper over `rankHaulDestinations`. `rankHaulDestinations` is also the default chooser for `haul_load` and for `sell_spot` when delivery enforcement is on (which it is not in a default `--seed 1` run). A premium buyer can be silently excluded by a per-sale cap.

- Evidence class: `runtime-probed` (`run/probe-matrix.out.json`, `run/probe-settle.out.json`); `source-verified` for registration/call sites.

## Registration and reachability

- `get_elevator_matrix` is defined at `src/farmbench/tools/registry/logistics.ts:849` (order 54.25, `domain: 'logistics'`, `readOnly: true`) and dispatches as `code: 'OK'`.
- It calls `rankHaulDestinations(state, context, cropId, quantityBu, moisturePct)` (`logistics.ts:482`).
- `rankHaulDestinations` is also called by:
  - `haul_load` (`logistics.ts:1108`) to compute the default `dest` and return `rankedDestinations`;
  - `settle_elevator` (`logistics.ts:1671`) to price a partial/whole settling lot;
  - `sell_spot` (`markets-tool-sell-spot.ts:306`) when `enforceDelivery` is true;
  - `storage.ts:2163` for storage-overflow ranking.

## Is the ranking actually used to choose the destination?

- `haul_load` prefers a same-day booking's `rankedBuyerId`; absent a booking, it falls back to `ranked[0].buyerId` (`logistics.ts:1108`). In `probe-settle.out.json` the scheduling used the matrix's top buyer (`direct_csa`) and the receipt carried `buyerId: direct_csa`.
- `settle_elevator` defaults `dest` to `lot.buyerId` (set by the haul) and then `lot.storageStructureId`. So once a haul is booked, the ranked buyer is sticky on the lot.
- `get_elevator_matrix` itself is advisory: it does not persist the choice; the agent must pass the chosen `dest` into `schedule_delivery`/`haul_load` or rely on the defaults. `rankingBypassed: true` is reported when the caller names a non-top `dest` (`probe-matrix.out.json`: `dest: spot_elevator`, `rankedBuyerId: coop_contract`, `rankingBypassed: true`).

## Caveat: the 22% premium buyer is excluded above 600 bu

`rankHaulDestinations` filters channels through `premiumChannelEligible` (`logistics.ts:439`), which treats the channel's `daily_capacity_units` (from `markets.json`, e.g. `direct_csa: 600`) as a **per-sale** cap:

```ts
if (directCapacityRemaining(capacity, soldToday) < quantityBu - 1e-9) return false;
```

Probe `probe-matrix.out.json` (1,000 bu corn) returned only `coop_contract` and `spot_elevator`; `direct_csa` (22% premium) and `food_hub` (8%, needs `local_csa` certification) were dropped before ranking. At 500 bu (`probe-competitor.out.json`) `direct_csa` is restored as the top offer. Meanwhile `receiving.json` gives `direct_csa` a 2,000 bu/day receiving key, so the per-sale cap and the receiving capacity disagree.

## Fix

- Use the receiving capacity as the day-aggregated cap and track `directSales` per day for the channel (the direct-channel path already does this in `market-channels.ts`), instead of treating `daily_capacity_units` as a single-sale gate. At minimum, surface a reason row ("excluded: daily capacity 600 < quantity 1000") rather than silently omitting the best-premium buyer.
- Mark `get_elevator_matrix`'s chosen destination as an explicit `enablingArgs` the agent can pass to `schedule_delivery` (e.g. `nextAction: { tool: 'schedule_delivery', args: { dest } }`) so the ranking is directly actionable.
- Add a doc/test noting that the ranking is the default chooser only in `haul_load`; `sell_spot` is not ranking-driven in the default run.
