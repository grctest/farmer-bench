# Stage 6 - Sale tool

**Question:** is `sellFinishedGoodLot` exposed, reachable and posted to cash through the dispatcher, and is `finishedGoodSaleGate` enforced on the live path?

**Status: works at `sell_product`. Dead at `sell_direct`, which is the outlet the tool descriptions and expiry alerts name.**

## Probe

```sh
bun probes/flower-probe.ts     # SEED=1, sell_product
bun probes/flower-probe2.ts    # SEED=1, sell_direct channels
```

Seed `1`. Observed for a 66.768 kg `florist_a` bouquet:

- `sell_product` -> `OK`, `{priceCentsPerKg: 4200, revenueCents: 280426}`; cash delta -1,596,503 includes line capital -1,800,000 and processing -76,929; NAV +73,497; elevator standing 50 -> 52; receivables unchanged (cash settlement).
- `sell_direct` `florist_direct` -> `UNIT_MISMATCH` `{expectedUnit: "bunch", actualUnit: "kg"}`.
- `sell_direct` `direct_local` / `direct_csa` -> `UNIT_MISMATCH` `{expectedUnit: "bu", actualUnit: "kg", reason: "ornamental bunches cannot enter a non-flower channel"}`.
- Expired batch -> `sell_product` `EXPIRED_PRODUCT` (gate enforced before cash).

## Source symbols inspected

| Symbol | Live caller chain |
|---|---|
| `sellFinishedGoodLot` (`tools/registry/markets.ts:154`) | `sell_product` handler (`:933`) -> `marketsToolEntries` (`:292`) -> `TOOL_REGISTRY` -> dispatcher |
| `finishedGoodSaleGate` (`value-added-processing.ts:625`) | `sellFinishedGoodLot` (`markets.ts:185`, `:239`); `sell_direct` (`market-channels.ts:877`); `donate` (`community.ts:429`); `sell_specialty` (`markets-specialty.ts:963`); limit fill (`market-system.ts:1612`) |
| `sell_product` availability | `availableToolsForState` (`tools/registry.ts:1059-1061`, `:1077`): visible when processed inventory or value-added lines/batches exist even with no livestock |
| `sell_direct` (`tools/registry/market-channels.ts`) | `marketChannelsToolEntries` -> `TOOL_REGISTRY`; unit resolution `:597`, lot filter `:603-611`, ornamental gate `:826-847`, cooling `:799`, finished-good gate `:876-894`, settlement `:1204`, `sellSpotLot` `:1259` |
| `channelSaleUnit` (`engine/direct-channels.ts:37`) | `sell_direct`, `get_market_channels` (`quotes.ts:312`) |
| `structureInUse` (`tools/registry/structures.ts:53`) | `sell_structure` handler; names `decommission_processing_line` (`:82`) and `decommission_postharvest_line` (`:90`) |

## What works

- `sellFinishedGoodLot` is reachable through a real registered tool (`sell_product`) and settles to cash with a balanced ledger posting; buyer standing moves through `recordBuyerSale`.
- The sale consumes the finished lot and leaves the batch high-water mark intact.
- `finishedGoodSaleGate` is checked twice in the helper (candidate filter and pre-sale) and again in every other outlet that can reach a finished lot.
- The caller-supplied price is not used (stage 7).

## What is broken / missing

1. **`sell_direct` cannot sell a finished flower good.** `channelSaleUnit` returns `bunch` for `florist_direct` (capacity unit), so `matchingLots` filters on `unit === 'bunch'` and finds no `kg` finished lot (`market-channels.ts:597-611`). On channels with no declared unit the shared ornamental gate treats the finished lot as a bunch (`assertLotSaleable` -> `bushelOnlyLotBlock` because `handlingClass: ornamental` was copied from the source) and refuses it with `expectedUnit: bu` (`:826-847`). Yet the process tool description (`tools/registry/value-added-processing.ts:116`) and every expiry alert (`observe-alerts.ts:2233`, `:1290`) tell the agent to use `sell_direct`.
2. **The direct capacity counter is in the wrong unit** even where a sale could pass: `directSalesCounterKey(channelId, crop, saleUnit)` books a `kg` quantity against a `bunch`/`bu` capacity (`market-channels.ts:938`, `:945-959`).
3. **The line's structure cannot be retired.** `sell_structure` points at `decommission_processing_line`, which is not a registered tool; the engine helper `decommissionProcessingLine` (`value-added-processing.ts:836`) has zero callers. Same for `decommission_postharvest_line`.
4. **`sell_product` does not run the shared lot hold/quarantine/unsound gate** (stage 3, finding F61-01) and does not run the seeded residue screen even though `residueTestRequired('processed_*')` is true; the finished-good branch returns before the residue test (`markets.ts:927-961` vs `:1054`).

## Fix

- Make finished goods unit-aware: resolve the channel unit from the finished lot (`kg`) or exempt finished goods from the bunch/ornamental gate; cap capacity in the same unit; and update the process/expiry hints to point at the outlet that can actually settle.
- Register `decommission_processing_line` (and the post-harvest sibling) or remove the phantom hint.
- Run `lotGradeHoldQuarantineBlock` and the residue screen on the finished-good branch too.
