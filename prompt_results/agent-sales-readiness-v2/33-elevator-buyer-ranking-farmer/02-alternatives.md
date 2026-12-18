# Stage 2 - Alternatives

**Question:** does `elevatorBuyerAlternatives` have a live caller and rank on net revenue,
not headline price?
**Verdict: PARTIAL.** It is live and sorts by net revenue, but it does not choose the
buyer on the haul/settle path, and its net is not the cash the settlement pays.

## What works

- `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` is a pure, deterministic
  function: it prices each buyer's gross, basis, premium, drying, transport and queue
  idle cost, then sorts by `netRevenueCents` descending, then `queueWaitHours`, then
  `buyerId` (`compareCodeUnits`).
- It has a live caller: `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations`
  calls it (logistics.ts line 520). `rankHaulDestinations` is called by
  `get_elevator_matrix`, `haul_load`, `settle_elevator`, `sell_spot` (only when
  delivery is enforced) and the storage overflow advisory
  (`src/farmbench/tools/registry/storage.ts`, `UNSAFE_STORAGE` branch).
- Net revenue is genuinely net of headline-price-neutral costs: two buyers with the same
  price order by premium/basis minus drying/freight/queue, not by headline price.
  Seed-1 probe, 1,000 bu corn at 18%: `coop_contract` 449,446 (premium 9 c/bu,
  freight 1,554) ranked above `spot_elevator` 435,340 (freight 6,660).

## What is broken or missing for an AI agent

1. **The ranking is not the buyer chooser.** In `haul_load`, `dest` comes from the
   same-day delivery booking (`bookedBuyerId`), and the ranking is only a fallback
   before the mandatory-booking refusal. In `settle_elevator`, `dest` is the lot's
   stamped `buyerId`; the ranking only supplies its premium/basis. In `sell_spot`
   with the default opening state, `enforceDelivery` is false so the ranking is not
   called at all (see stage 7).
2. **Ranking net != settlement cash.** The ranked net subtracts freight, drying at the
   catalog midpoint rate and queue idle, but not scale shrink, handling, grade
   haircut, certification or reputation terms. Settlement charges shrink at 8 c/bu/pt,
   handling (3 c/bu at haul), the grade ladder and the terms multiplier, and freight is
   already paid at haul. Seed-1 probe, 1,000 bu corn 18%:
   ranked `spot_elevator` 435,340 vs settled 417,370 (gap 17,970 =
   18,630 shrink + 6,000 drying-rate difference - 6,660 freight).
3. **`selectElevatorBuyer` is published with no caller.** Only the public barrels and
   `api-manifest.json` reference it; no engine or tool path calls it
   (`src/farmbench/engine/elevator.ts#selectElevatorBuyer`).

## How to fix

- Make one offer-pricing function shared by ranking and settlement, or label the
  ranked net explicitly as `estimateBeforeShrinkAndGrade` and publish the missing
  deduction fields beside it.
- Have `haul_load`/`settle_elevator` either consult the ranking or publish the ranking
  delta for the booked buyer (`rankedBuyerId` vs `dest`) so an agent knows it bypassed
  the ranking.
- Wire `selectElevatorBuyer` into the haul path, or delete it and add it to the
  authority map as advisory-no-caller.

## Evidence

- Live-caller chain: `logistics.ts#rankHaulDestinations` (line 432) ->
  `elevator.ts#elevatorBuyerAlternatives` (line 520); callers at logistics.ts
  lines 833, 1035, 1573, `markets-tool-sell-spot.ts` line 311,
  `storage.ts` line 1976.
- Seed-1 probe: `rankHaulDestinations(state, ctx, 'corn', 1000, 18)` ->
  `[{coop_contract, net 449446}, {spot_elevator, net 435340}]`.
