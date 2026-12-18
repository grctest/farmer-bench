# Stage 1 - Orientation

Question: does observation expose the run-level enforcement setting and whether the buyer requires delivery?

**Verdict: PARTIAL.** Through dedicated read tools the agent can see receiving slots, per-buyer standing and elevator contention, but the observation's sales projection is pruned to nothing and no surface states the delivery policy before acting.

## What works

- **source-verified** The `SalesObservation` type and builder can carry an elevator block with slots, capacity, booked units, queue days, operating hours and `deliverySlots` for spot grain, with `enablingTool` pointing at `get_elevator_slots` (`src/farmbench/engine/observe.ts:2279-2498`, `:2460-2531`; `src/farmbench/engine/observe-views.ts:1947-1975`), plus buyer terms with the standing band, blacklist, price/terms multipliers and processor standing (`enablingTool: 'get_market_standing'`, `observe-views.ts:2015-2034`).
- **runtime-probed** In practice that sales projection is mostly unobservable: `SALES_SLICE_CHAR_BUDGET` is 900 characters for the whole slice, and the prune order drops `buyerTerms` first, then `marketing`, `contracts`, `elevator`, ... (`src/farmbench/engine/observe-views-slices.ts:41-69`, `:82-92`). With the seed-1 opening inventory (and again with an added corn lot) `buildSalesObservationSlices(state)` and `buildObservation(state).sales` were **undefined** - the whole slice was pruned.
- **source-verified** The marketing slice points price/HTA/basis advice at `sell_spot`, `price_hta` or `sign_marketing_contract` (`lat.md/marketing-channels.md:51`; `src/farmbench/engine/observe-views.ts` `buildSalesObservationSlices`).
- **source-verified** Stored grain lots publish grade, moisture, mycotoxin/silo-heating risk and an enabling tool (`sell_spot` when sample grade is suspected) in the storage slice (`src/farmbench/engine/observe-views-slices.ts:184-261`).
- **source-verified** Profit opportunities include `sell_spot` and `settle_elevator` (the latter with `enablingTool: 'haul_load'`), so the delivery chain is at least named somewhere pre-sale (`src/farmbench/engine/profit-opportunities.ts:324-339`).
- **runtime-probed** `get_elevator_slots` on seed 1 returns the shared arena slots with capacity/booked/available; the observation also raises a "slot fully booked; call get_elevator_slots" alert from persisted arena state (`src/farmbench/engine/observe-alerts.ts:3268-3282`).

## What is broken or missing

- **source-verified** Nothing in `buildObservation` reports the run-level delivery policy. There is no `deliveryEnforcement`, `enforceDelivery` or equivalent field anywhere in `src/farmbench/engine/observe*.ts`; the only `enablingTool: 'schedule_delivery'` in `observe.ts` is the generic logistics slice (`src/farmbench/engine/observe.ts:334-345`).
- **source-verified** `get_elevator_slots` reports arena slots only (`src/farmbench/tools/registry/foundation.ts#elevatorSlotReport` at `:1015-1034`), and `get_market_standing` reports standing/blacklist/direct sales only (`src/farmbench/tools/registry/market-channels.ts:439-461`). Neither says whether a spot sale requires a booking and haul.
- **source-verified** A booked delivery does appear as a near-term deadline, but `scheduledDeadline` attaches no `enablingTool` for `kind: 'delivery'` (`src/farmbench/engine/observe-alerts.ts:546-572`), so the agent sees a due day without the tool to act.
- **runtime-probed** In the default seed-1 state the enforcement policy is discoverable only by calling a sale/logistics tool: `deliveryEnforcementEnabled(state)` is `true`, yet `sell_spot` returns `deliveryEnforcementEnabled: false` and `settle_elevator` returns `true` on the same state (see stage 6).
- **source-verified** Even the partial sales context (buyer terms, elevator capacity) is squeezed out by the 900-character `SALES_SLICE_CHAR_BUDGET`; the first two slices pruned are exactly the ones an agent needs to plan a delivery (`observe-views-slices.ts:51-58`).

## Fix

Publish a `deliveryPolicy` row on the market/logistics observation (and in `get_elevator_matrix`/`get_elevator_slots`) containing `{enforced, source, requiresBooking, requiresHaul, receivingSlotsByBuyer}` derived from `deliveryEnforcementEnabled` and `deliverySlotsForDest`. Add `enablingTool: 'haul_load'` (or `schedule_delivery`) to delivery deadlines in `scheduledDeadline`. Raise or re-scope `SALES_SLICE_CHAR_BUDGET` (or prune saleableLots detail before buyerTerms/elevator) so the buyer-terms and elevator slices survive a normal inventory.
