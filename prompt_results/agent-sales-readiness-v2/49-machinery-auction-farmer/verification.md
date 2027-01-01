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

## Post-implementation verification (2026-12-31)

New fixed-seed probe: `probes/probe-auction-fixes.seed1.ts` (captured to
`probes/probe-auction-fixes.seed1.out`). The original audit probes are retained
unchanged as pre-fix evidence; their step order assumes the old F7 rejection of
`priceCents` and the old F4 allowance to sell an undelivered machine.

Commands and results:

```sh
# 1. New fixed-seed probe — all fixes, exact observed results
bun prompt_results/agent-sales-readiness-v2/49-machinery-auction-farmer/probes/probe-auction-fixes.seed1.ts
# PASS (exit 0):
# OBS_AND_AUTHORITY: obsMachineAuctions present; observationEqualsSettlement true;
#   statusAuction hammer matches quote; failedRelistCost 7500;
#   quoteFields cappedByAuthority/authorityCeilingCents/wearPct/agingPct
# RELIST_REDRAW: failed 735675 -> same-day relisted 689850, relistCount 1, freshDraw true
# OPENING_DISPOSAL_ACCOUNTING: proceeds 698605, gain 0, loss 839857, equipment -1538462
# DELIVERY_GATE: undelivered MACHINE_NOT_DELIVERED/cancel_machine_order; delivered OK
# OPENING_AGE_LIVE: stamp -3:1, agingPct 0.15 -> 0.35, gross 358358 -> 68378
# SCHEMA_AND_IGNORED_PRICE: narrow schemas; listIgnoredArgs/ settleIgnoredArgs ["priceCents"]

# 2. Regression tests (new)
bun test tests/unit/machinery-auction-readiness.test.ts
# 6 pass, 0 fail (22 expect calls)

# 3. Existing auction/observation/engine tests touched by the changes
bun test tests/unit/engine/enh-slice-13b.test.ts \
  tests/unit/engine/enh-repair-quote-authority.test.ts \
  tests/unit/backlog-root-r26.test.ts
# 18 pass, 0 fail

bun test tests/unit/engine/p0-observation-exposure.test.ts -t auction
# 2 pass, 0 fail (auction listing + land auction)

bun test tests/unit/tools/wave6-tool-contract-parity.test.ts
# all pass except pre-existing dealer-quote buy_machine DUPLICATE_EQUIPMENT (out of scope)

# 4. Type/lint scoped checks
bunx biome check <touched source/test files>
# no errors introduced (remaining warnings are pre-existing)
bun run lat check
# exit 1 on 278 pre-existing repo-wide lat errors; no errors reference
# lat.md/machinery-labor.md (the only lat file changed)

bun run types
# environment-limited: `tsc --noEmit` did not finish within 150 s and was
# terminated (no diagnostics emitted). Runtime execution of probes/tests is the
# verification evidence for the changed types.
```

Key observed results (seed 1):

- `sales.machineAuctions[0]` = `MA-planter_8row-0`, reserve 900,000, gross
  735,675, `reserveMet: false`, `enablingTool: settle_machine_auction`; the
  budgeted `sales.auctions` remained pruned (`salesCharLength` 10,941).
- Observation estimate == settlement gross (735,675) for `planter_8row`.
- Same-day relist produced a fresh draw (735,675 → 689,850) with `relistCount: 1`.
- Undelivered `subsoiler` (`availableDay 8`) refused `MACHINE_NOT_DELIVERED` on
  day 1 and accepted on day 8.
- Opening-fleet `utility_tractor_75` stamped `acquisitionYearIndex: -3`,
  `acquisitionDay: 1`; `agingPct` 0.15 at year 0 → 0.35 at year 4; gross
  358,358 → 68,378.
- Auction schemas expose only handler/price-echo keys; `priceCents` is echoed in
  `ignoredArgs` for list and settle.


