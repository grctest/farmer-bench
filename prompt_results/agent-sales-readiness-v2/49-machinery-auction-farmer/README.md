# Machinery-auction farmer — agentic readiness audit (v2, re-run on current source)

**Lens.** Hammer from book, condition, hours, age and seeded noise; reserve failure and relist cost. Scope is machinery-auction value flow only.

**Evidence legend.** `[SV]` source-verified by direct read and live-caller chain. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed artifact (`docs/reference/scripted-year-baseline.json`). No live model provider was invoked.

## Verdict

**Ready with minor observability gaps.** All four suspected dead helpers are live: `auctionRealisedGrossCents` derives the hammer from book × condition × hours × age × seeded noise, `auctionMeetsReserve` gates settlement, `auctionSettlement` nets commission/transport and posts cash, and `AUCTION_RELIST_COST_CENTS` is charged once on a failed reserve. Seed-1 probes confirmed a failed reserve posts −7,500c, relisting is free, a winning hammer posts +936,473c, and the same seed reproduces gross 980,900c / noise −0.0191 across sessions. Remaining gaps are discovery (no hammer/reserve readout in observation) and silent caller-price ignore.

## Grounding

Read root `README.md` and the non-test docs, especially `lat.md/machinery-labor.md#Acquisition and auctions`, `lat.md/events-markets.md#Markets and prices`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tool-catalog.md#Machinery and labor`, `lat.md/agent-readiness.md#Sales and valuation prompts`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | No auction lots/hammer estimates in the seed-1 sales slice. |
| 2. Hammer inputs | [stage-2-hammer-inputs.md](stage-2-hammer-inputs.md) | Book, condition, hours, age and seeded noise all live. |
| 3. Reserve gate | [stage-3-reserve-gate.md](stage-3-reserve-gate.md) | Failed reserve blocks settlement and posts the fee. |
| 4. Settlement | [stage-4-settlement.md](stage-4-settlement.md) | Hammer nets commission/transport and posts cash/gain/loss. |
| 5. Relist cost | [stage-5-relist-cost.md](stage-5-relist-cost.md) | 7,500c charged on failure, 0 on relist. |
| 6. Auction tools | [stage-6-auction-tools.md](stage-6-auction-tools.md) | list/settle/relist all exposed and reachable. |
| 7. Determinism | [stage-7-determinism.md](stage-7-determinism.md) | Same seed reproduces hammer; same-day relist cannot re-roll. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Probe + proxy lens delta. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01..F-02 (both LOW/MEDIUM). |

## Cross-cutting source facts

- `auctionToolEntries` (`tools/registry/machinery-auction.ts:24-472`): `list_machine_auction` order 45.5 (`:28`), `settle_machine_auction` order 45.6 (`:114`), `relist_machine_auction` order 45.7 (`:369`), spread into `machineryToolEntries` at `tools/registry/machinery.ts:1639`.
- Hammer: `engine/machinery.ts#auctionRealisedGrossCents:1560-1616`, `#auctionMeetsReserve:1619-1633`, `#auctionHammerWithReserve:1639-1656`, `#auctionSettlement:1711-1730`, `#AUCTION_RELIST_COST_CENTS:1435`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR:1441`, `#machineAgeYearsAt:1465`.
- Settlement calls: `machinery-auction.ts:186` (realised), `:202` (reserve gate), `:219-273` (fee branch), `:275-362` (cash post and machine removal). `MACHINE_IN_USE` at `:50,157,412`.
- `boundMachineIds(state.workOrders)` is the shared work-order binding authority (`engine/scheduler/work-orders.ts`).
