# The live animal auction farmer — agentic readiness audit (v2, re-run)

Audited under one narrow lens: sealed bids, reserve, commission, shrink and yardage, with a required real unsold loss on reserve failure. The agent calls `manageLivestockDepth` action=auction, sets a reserve, reads sealed bids and verifies deductions reduce ledger cash; a below-reserve run must leave the animal unsold with a recorded loss. Custom slaughter and private treaty are out of scope.

## Grounding and evidence labels

- Non-test `lat.md/*.md` only (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus root `README.md`; focus on `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/livestock.md`.
- **source-verified** = definition + live-caller chain opened in current `src/`; **runtime-probed** = observed `--seed 1` `farmbench play` result (bun 1.4.5); **committed-artifact** = `scripted-year-baseline.json` / `scripted.ts`. No live model provider; no files outside this folder modified.

## Verdict

**Partially ready.** Auction is genuinely settled: sealed bids resolve a winner and commission/shrink/yardage reduce posted cash, while caller reserve/fee args are ignored. One HIGH gap remains — a reserve-failed auction records no loss, leaving state and ledger unchanged — plus four lower gaps (no committed scenario, split bid helper, literal commission default, no pre-sale reserve read).

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Auction action, bid bands and fees readable (`get_auction_quote`, runtime-probed). |
| 2. Tool | [stage-2-tool.md](stage-2-tool.md) | `manage_livestock action:auction` exposed, routed, caller args ignored. |
| 3. Bids | [stage-3-bids.md](stage-3-bids.md) | Sealed bid ladder consumed by the live tool; quote helper split. |
| 4. Sale | [stage-4-sale.md](stage-4-sale.md) | Commission/shrink/yardage reduce cash (runtime-probed). |
| 5. Constants | [stage-5-constants.md](stage-5-constants.md) | Reserve fraction live; commission default is a literal. |
| 6. Reserve failure | [stage-6-reserve-failure.md](stage-6-reserve-failure.md) | **HIGH:** unsold run records no loss. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | Reserve-met run observed at seed 1; failed branch source-verified. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No committed auction scenario using the tool. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 5 open + 1 resolved. |

## Cross-cutting facts (source-verified)

- Tool chain: `manageLivestockDepth` (`tools/livestock/registry-livestock-depth.ts:163`) → `auctionBidsForState` (`:366`) → `auctionSale` (`engine/livestock-processing.ts:472`, called at `:375`) → ledger cash post (`registry-livestock-depth.ts:407+`).
- Fee authority: `auctionFeeSchedule` (`livestock-processing.ts:335-355`) uses `AUCTION_BASE_COMMISSION_BPS` (`:39`) and `AUCTION_YARDAGE_CENTS_PER_HEAD`.
- Reserve: `AUCTION_RESERVE_FRACTION = 0.85` (`registry-livestock-depth.ts:70`) applied at `:372-374`.
- Quote read: `auctionBidsFromPrice` (`livestock-processing.ts:894`) → `quotes.ts:533` → `get_auction_quote`.
