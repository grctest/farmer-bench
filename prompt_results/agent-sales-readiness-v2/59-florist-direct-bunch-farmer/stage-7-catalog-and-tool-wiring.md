# Stage 7 - Catalog and tool wiring

- Status: **works**, with a Medium identity defect.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/catalog/data/markets/markets.json` (`florist_direct` 101-116, `flower_cull` 117-126, `direct_local`, `direct_csa`, `food_hub`), `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`, `#getBuyerStanding`.

## What works

The catalog contains real florist channels:

- `florist_direct`: crop ids `cut_flowers`, `sunflower_flowers`; morning slot; 18% premium; 2,400 bunches/day; `capacity_unit: bunch`; accepted `florist_a/b/c`; 2 labour minutes/bunch.
- `flower_cull`: same crops; afternoon slot; -60% premium; 900 bunches/day; accepts only `cull`.

They sit beside `direct_local`, `direct_csa` and `food_hub`, and `marketChannelsToolEntries` exposes `sell_direct`, which routes by channel id through the dispatcher.

## What is broken

Both florist channels declare `buyer_contact_id: "elevator-staff"`, the same contact as the elevator. `buyerStandingKey` folds the named staff contact into `COUNTERPARTY.elevator`, so delivering to a florist moves the elevator's standing and a missed elevator window discounts the florist premium. The florist has no distinct counterparty identity.

## Fix

Give each florist channel its own `buyer_contact_id` (or key standing by channel id when the channel type is direct), and seed its own standing.
