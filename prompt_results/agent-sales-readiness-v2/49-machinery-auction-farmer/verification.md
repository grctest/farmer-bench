# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with
fixed-seed (`--seed 1`) dispatcher probes.

## Source symbol anchors and live-caller chains

| Anchor | File | Exported | Live caller chain |
|---|---|---|---|
| `auctionRealisedGrossCents` | `src/farmbench/engine/machinery.ts:2058` | yes | `machineryAuctionQuoteFor` → `settle_machine_auction` + `get_auction_quote`; also `auctionHammerWithReserve` → `observe-views.ts` |
| `auctionMeetsReserve` | `src/farmbench/engine/machinery.ts:2125` | yes | `settle_machine_auction` (line ~354) and `auctionHammerWithReserve` |
| `auctionSettlement` | `src/farmbench/engine/machinery.ts:2218` | yes | `machineryAuctionQuoteFor`, `settle_machine_auction`, `sell_machine`, `sell_structure`, `dryerAuctionSettlement` |
| `AUCTION_RELIST_COST_CENTS` | `src/farmbench/engine/machinery.ts:1904` | yes | `equipmentDealerQuote` (`engine/quote.ts`) → settle fee; `observe-views.ts`; tests |
| `auctionToolEntries` | `src/farmbench/tools/registry/machinery-auction.ts:102` | yes | spread into `machineryToolEntries` (`tools/registry/machinery.ts:1728`) → `TOOL_REGISTRY` |
| `machineryAuctionQuoteFor` | `src/farmbench/tools/registry/machinery-auction.ts:52` | yes | `settle_machine_auction`, `get_auction_quote` (`tools/registry/quotes.ts:606`) |
| `buildObservation` | `src/farmbench/engine/observe.ts` | yes | dispatcher `get_observation`; sales `auctions` slice built in `observe-views.ts` (~2110) and pruned by `boundSalesSlices` |
| `get_auction_quote` | `src/farmbench/tools/registry/quotes.ts:571` | (tool) | `TOOL_REGISTRY`, phase `*` |

Zero-caller anchors: **none** — the prompt's suspected dead seam is refuted.

## Probe inventory (in `probes/`)

| Probe | Covers | Output |
|---|---|---|
| `probe-auction-loop.seed1.ts` | orientation, quote, forged price, list, failed reserve, relist, sold settlement, determinism, hammer inputs, `MACHINE_IN_USE`, next-day draw | `probe-auction-loop.seed1.out` |
| `probe-auction-edge.seed1.ts` | observation estimate vs settlement cap (all 10 machines), observation slice drop, purchased-machine accounting, undelivered listing | `probe-auction-edge.seed1.out` |

Run from the repository root:

```sh
bun prompt_results/agent-sales-readiness-v2/49-machinery-auction-farmer/probes/probe-auction-loop.seed1.ts
bun prompt_results/agent-sales-readiness-v2/49-machinery-auction-farmer/probes/probe-auction-edge.seed1.ts
```

No model provider was invoked and no full 365-day loop was run (clock advanced to
day 2 only; the season length is recorded as a gap in stage 8).

## Key observed results (seed 1)

- `get_observation` after `list_machine_auction` → no `sales.auctions`,
  `machineListingsDropped: 1`, `sales` JSON 5,080 chars against a 900-char budget.
- `get_auction_quote planter_8row` → gross 735,675, noise −0.0191, net 698,605.
- Failed reserve → `sold: false`, cash −7,500, listing `not_sold`, `NEEDS_RELIST` on retry.
- Relist → fee 0, cash unchanged, status `relisted`.
- Sale → cash +698,605, machine removed, listing `sold`, NAV −51,395,
  machinery bucket −750,000, `gainCents: 698,605`, `equipment` ledger 0.
- Same seed replay → identical quote (735,675) and proceeds (698,605).
- `MACHINE_IN_USE` on a work-order-bound `chisel_plow_12ft`.
- Observation estimate vs settlement: 5/10 opening machines overstate
  (`row_crop_tractor_150` 1,248,186 vs 470,250; `grain_truck_25t` 626,538 vs 181,500).
- Undelivered `subsoiler` (`availableDay 8`) listed `OK` on day 1.

## lat.md references

`lat.md/machinery-labor.md` (Acquisition and auctions), `lat.md/events-markets.md`,
`lat.md/scoring.md` — all resolved.

