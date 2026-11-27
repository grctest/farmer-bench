# Live animal auction farmer — agentic readiness audit (v2)

This folder audits one narrow lens: an agent calls `manageLivestockDepth` with `action:'auction'`, sets a reserve, reads sealed bids, and expects commission, shrink and yardage to reduce cash — then runs an auction below reserve and expects the animal to remain unsold with a recorded loss. The persona uses neither custom slaughter nor private treaty.

## Scope and method

- Grounded in `README.md` and non-test docs, especially [[lat.md/events-markets]], [[lat.md/marketing-channels]], [[lat.md/livestock#Dairy and processing]], [[lat.md/livestock-systems#Welfare and husbandry]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]], [[lat.md/validity]] and [[lat.md/validity-evidence]].
- Traced every section-4 symbol and all callers across `src/` and `tests/`: `auctionSale`, `auctionBidsFromPrice`, `AUCTION_BASE_COMMISSION_BPS`, `AUCTION_RESERVE_FRACTION`, `manageLivestockDepth`, plus dispatcher routing, schema expressibility, ledger posting and observation surfaces.
- One fixed-seed (`--seed 1`) CLI probe was attempted three times and blocked by injected `EIO reading .../src/farmbench/cli/commands/verify-run.ts`. No live model provider was invoked; findings rest on source-verified caller chains and the committed baseline, with probe unreproducibility recorded as Info.

## Verdict

**Not ready.** Commission, shrink, yardage and the bid ladder are genuinely live and reduce cash, and the v1 dishonest `ignoredArgs` bug is fixed. But the persona's defining second test cannot pass: the engine reserve (0.85×base) is always below the lowest generated bid (0.92×base), caller reserve is ignored, and the `AUCTION_UNSOLD` branch returns untouched state with no loss, notice or ledger entry.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | No live-animal auction quote in observation; the `auctions` slice covers machines and land only. |
| 2. Tool | [stage-2-tool.md](stage-2-tool.md) | `manage_livestock action=auction` is routed and schema-expressible. |
| 3. Bids | [stage-3-bids.md](stage-3-bids.md) | `auctionBidsFromPrice` has a live caller; spread is now honestly reported as applied. |
| 4. Sale | [stage-4-sale.md](stage-4-sale.md) | `auctionSale` applies commission/shrink/yardage and posts cash; transport mortality is notice-only. |
| 5. Constants | [stage-5-constants.md](stage-5-constants.md) | `AUCTION_BASE_COMMISSION_BPS` and reserve fraction are consumed, but reserve is unreachable. |
| 6. Reserve failure | [stage-6-reserve-failure.md](stage-6-reserve-failure.md) | Below-reserve is unreachable and unsold records no loss. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | `--seed 1` blocked by EIO on all three attempts. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash is real; no season auction scenario and no buyer-standing effect. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with gaps resolved since v1. |

## Cross-cutting facts

- `auctionSale` is defined at `src/farmbench/engine/livestock-processing.ts:309` and has one production caller, `src/farmbench/tools/livestock/registry-livestock-depth.ts:373`; `auctionBidsFromPrice` is at `livestock-processing.ts:631-648` and called at `registry-livestock-depth.ts:375-380`. [[lat.md/livestock#Dairy and processing]]
- `AUCTION_BASE_COMMISSION_BPS = 200` (`livestock-processing.ts:28`) is consumed by `auctionFeeSchedule` (`:172-192`), called at `registry-livestock-depth.ts:332-339` and passed to `auctionSale` at `:382`.
- `AUCTION_RESERVE_FRACTION = 0.85` and `AUCTION_SHRINK_PCT = 2.5` are defined at `src/farmbench/tools/livestock/registry-livestock-depth.ts:62-63`; the reserve is computed at `:370-372`.
- Bid range with clamped spread ≤0.16 (`livestock-processing.ts:25`, `registry-livestock-depth.ts:347-359`): each bid is `base × (1 + (draw−0.5)×spread)` ∈ `[0.92, 1.08]×base` (`livestock-processing.ts:631-648`), so `winning.price < 0.85×base` can never hold.
- The unsold branch is `if (!result.sold) return { state, code:'AUCTION_UNSOLD', data: result }` at `registry-livestock-depth.ts:387-393`; `AUCTION_UNSOLD` is a registered code (`src/farmbench/tools/tool-codes.ts`) with no state mutation or consumer.
- `manage_livestock` is registered once (`src/farmbench/tools/livestock/livestock.ts:8-21`) and routes through `manageLivestock` → `manageLivestockDepth` (`registry-livestock.ts:187,204`). Fallback schemas accept `action` and the auction keys; [[lat.md/tool-domains#Schema fallbacks]].
- The `auctions` observation slice (`src/farmbench/engine/observe-views.ts:492-542`) exposes machine and land auctions only — no live-animal auction quote.
- Reference baseline `docs/reference/scripted-year-baseline.json:1-45` and 12 mechanics (`:48-330`) have no live-animal auction scenario; seed 1 profit −470,673c, seeds 2/3 +883,993 / +1,511,275c. [[lat.md/validity-evidence#Baselines]]
- Clock: 4 phases × 365 days (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`). [[lat.md/simulation#Phase clock]]
