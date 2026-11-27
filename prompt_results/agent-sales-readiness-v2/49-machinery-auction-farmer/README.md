# Machinery-auction farmer — agentic readiness audit (v2)

**Lens.** Hammer from book, condition, hours, age and seeded noise; reserve failure and relist cost. Excludes direct equipment sale and field work except where they change auction value.

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## Verdict

**Ready with one observability gap (source-verified).** All named helpers have live callers: book/condition/hours/age/noise feed `auctionRealisedGrossCents`, the engine reserve genuinely blocks settlement, `auctionSettlement` posts cash and removes the machine, and the 7,500c failed-sale fee is charged once. The auction tools are reachable via `machineryToolEntries`. The published hammer estimate uses a state-derived seed while settlement uses the invocation-context seed, so the estimate can diverge from the realized hammer.

## Grounding

Non-test docs: root `README.md`, `lat.md/machinery-labor.md#Acquisition and auctions`, `lat.md/events-markets.md#Events`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tool-catalog.md#Machinery and labor`, `lat.md/tool-plumbing.md#Machinery and operations tools`, `lat.md/simulation.md#Determinism`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lots and hammer estimate observable; seed source differs. |
| 2. Hammer inputs | [stage-2-hammer-inputs.md](stage-2-hammer-inputs.md) | Book/condition/hours/age/noise all move hammer. |
| 3. Reserve gate | [stage-3-reserve-gate.md](stage-3-reserve-gate.md) | Failed reserve blocks settlement and charges fee. |
| 4. Settlement | [stage-4-settlement.md](stage-4-settlement.md) | Cash, gain/loss and machine removal live. |
| 5. Relist cost | [stage-5-relist-cost.md](stage-5-relist-cost.md) | 7,500c charged on failure; relist free and reachable. |
| 6. Auction tools | [stage-6-auction-tools.md](stage-6-auction-tools.md) | All three tools registered; no caller price. |
| 7. Determinism | [stage-7-determinism.md](stage-7-determinism.md) | Seeded stream; not probed. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Source-verified; no probe. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01..F-03. |

## Cross-cutting source facts

- Helpers at `src/farmbench/engine/machinery.ts`: `AUCTION_RELIST_COST_CENTS:1435`, `AUCTION_MARKET_NOISE_PCT:1432`, `AUCTION_HOURS_SCALE:1438`, `AUCTION_AGE_DEPRECIATION_PER_YEAR:1441`, `machineAgeYearsAt:1465`, `auctionRealisedGrossCents:1560`, `auctionMeetsReserve:1619`, `auctionHammerWithReserve:1639`, `auctionSettlement:1711`.
- Tools at `src/farmbench/tools/registry/machinery-auction.ts`: `auctionToolEntries:24`, `list_machine_auction:28`, `settle_machine_auction:114`, `relist_machine_auction:369`; spread via `src/farmbench/tools/registry/machinery.ts:1627` into `registry.ts:181`.
