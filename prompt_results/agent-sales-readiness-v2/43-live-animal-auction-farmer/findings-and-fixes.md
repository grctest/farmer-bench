# Findings and fixes — live animal auction farmer

Severity-ranked findings from an original, source-verified audit of the sealed-bid reserve/commission/shrink/yardage lens against the current tree. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`; the v1 dishonest-argument reporting bug is now fixed and is listed under **Resolved since v1**. The fixed-seed probe was attempted three times and blocked by EIO, so no runtime figures are claimed. [[lat.md/livestock#Dairy and processing]]

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Below-reserve auction is unreachable: engine reserve 0.85×base vs bids ≥0.92×base; caller reserve ignored; `NO_BIDS` impossible. | 5, 6 |
| F-02 | **Critical** | Unsold result writes no state, ledger, notice, receivable or loss; no code consumes `AUCTION_UNSOLD`. | 6, 8 |
| F-03 | Medium-High | No live-animal auction orientation: observation `auctions` slice is machine/land only; no quote tool or opportunity. | 1, 2 |
| F-04 | Medium | `bidSpreadFraction` in `[0,0.16]` is caller-settable, so the agent can shape the bid ladder. | 3 |
| F-05 | Medium | Transport mortality is reported but not removed from the herd; fixed 2.5% shrink ignores transport condition. | 4 |
| F-06 | Medium | Auction buyer never updates buyer standing/reputation. | 8 |
| F-07 | Medium-High | No live-animal auction season driver or score band; reference year is crop-and-layer plus a cull mechanic. | 8 |
| F-08 | **Info (works)** | `auctionSale`, `auctionBidsFromPrice`, `auctionFeeSchedule` and `AUCTION_BASE_COMMISSION_BPS` have live callers; deductions reach cash. | 3–5 |
| F-09 | Info | Fixed-seed probe unavailable: three attempts failed with EIO before any run started. | 7 |
| F-10 | **Info (works)** | Dispatcher route, single registration, schema fallbacks, sale gates, balanced ledger and 1460-tick clock verified. | 1, 2, 4, 8 |

---

## F-01 — Critical — below-reserve auction is unreachable

- **Evidence:** `AUCTION_RESERVE_FRACTION = 0.85` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:63`) applied at `:370-372`; bids come from `auctionBidsFromPrice` (`src/farmbench/engine/livestock-processing.ts:631-648`) with spread clamped to `[0,0.16]` (`registry-livestock-depth.ts:347-359`), giving bids in `[0.92,1.08]×base`; the `winning.price < reserve` test (`livestock-processing.ts:154-187`) can never be true. Default bidders are always three, so `NO_BIDS` is impossible. Caller `reserveCentsPerHead` is in the ignored set (`registry-livestock-depth.ts:340-346,365-369`).
- **Effect:** an agent can never run the reserve-met vs reserve-failed pair the persona requires; the `AUCTION_UNSOLD` branch is dead production code. [[lat.md/livestock#Dairy and processing]]
- **Fix:** accept a bounded caller reserve (`0 ≤ reserve ≤ base`, reject larger with `VALIDATION_ERROR`) or add a documented low-ball bid lane below `0.85×base`; add a seed-1 integration test asserting `code:'AUCTION_UNSOLD'`.

## F-02 — Critical — unsold outcome records no loss

- **Evidence:** `if (!result.sold) return { state, code:'AUCTION_UNSOLD', data: result }` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:387-393`) returns the untouched state. No ledger posting, notice, scheduled item, herd field or standing update exists in that branch; `AUCTION_UNSOLD` has no consumer beyond the result envelope.
- **Effect:** even if F-01 is fixed, a failed auction produces zero cash, receivable, NAV or buyer-standing impact — the persona's "real unsold loss" is not implemented. [[lat.md/validity-evidence#Baselines]]
- **Fix:** on unsold post a balanced loss (debit `auction_loss` / credit `livestock_value`), recompute cash, persist `unsoldLossCents`, emit a notice with an enabling tool, and assert the loss reaches `computeNav` (`src/farmbench/engine/scoring.ts#scoreFarmRun`).

## F-03 — Medium-High — no live-animal auction orientation

- **Evidence:** `buildObservation` has no auction/bid/reserve term; the `auctions` slice (`src/farmbench/engine/observe-views.ts:492-542`) is populated only from `state.machineAuctions` and `state.landAuctions`. The `manage_livestock` description (`src/farmbench/tools/livestock/livestock.ts:13-18`) does not name `auction`/`headCount`, and the only sales opportunity for a herd is generic (`src/farmbench/engine/profit-opportunities.ts:133-136`).
- **Effect:** a text-only agent has no legitimate way to learn the action, the required head count, the 0.85 reserve or the fee schedule; it must read source or guess. [[lat.md/tools#Observations]]
- **Fix:** add an auction observation field with base/reserve/fees/shrink and `enablingTool:'manage_livestock'`, advertise the action in the tool description/provider hint, and add an `auction_quote` read tool.

## F-04 — Medium — caller shapes the bid ladder

- **Evidence:** `auctionEconomicsArgs` includes `bidSpreadFraction` (`registry-livestock-depth.ts:340-346`); `:347-359` reads it, clamps to `[0,0.16]` and passes it to the bid helper at `:375-380`. It is now truthfully reported in `appliedArgs` (`:360-364`), so it is not dishonest, but it is caller-controlled.
- **Effect:** an agent can flatten or widen the ladder to influence the hammer price even though all other price formation is engine-owned.
- **Fix:** if spread is meant to be engine-owned, stop reading the caller key and always use `AUCTION_BID_SPREAD_FRACTION`; keep honest applied/ignored reporting either way.

## F-05 — Medium — transport mortality and shrink not fully settled

- **Evidence:** `transportWelfare` returns `mortalityHead` (`src/farmbench/engine/livestock-welfare.ts#transportWelfare`), but the auction removes exactly `headCount` (`registry-livestock-depth.ts:395`) and records no mortality movement. `shrinkPct` is fixed at `AUCTION_SHRINK_PCT = 2.5` (`:62,384`); transport's own shrink is echoed only at `:450`.
- **Effect:** a poor 30-hour journey changes the multiplier slightly but cannot kill an animal at auction or emit an auditable welfare finding; two shrink figures appear for one event. [[lat.md/livestock-systems#Welfare and husbandry]]
- **Fix:** deduct `transport.mortalityHead` before proceeds, reconcile the shrink channels without double counting, and echo all welfare fields plus a violation notice.

## F-06 — Medium — auction does not move buyer standing

- **Evidence:** the handler appends `counterpartyId: result.buyerId` (`registry-livestock-depth.ts:413`) but never writes `counterpartyStanding`/`livestock_buyer` or calls `recordSaleReputation`, unlike other sale paths (e.g. `src/farmbench/tools/livestock/registry-livestock-sales.ts`).
- **Effect:** buyer reputation is inert for the persona's primary channel; no premium/haircut can follow a sealed-bid sale or reserve breach. [[lat.md/community-welfare#Counterparty reputation]]
- **Fix:** update `extendedSystems.marketSalePaths.counterpartyStanding['livestock_buyer']` on settled and failed auctions and echo it in result data/observation.

## F-07 — Medium-High — no season evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json:1-45` plus 12 mechanics (`:48-330`) contain no live-animal auction scenario; the `livestock_cull_auction` mechanic (`:211-218`) calls `cull_livestock` (`src/farmbench/runner/scripted.ts:1127-1137`), not `manageLivestockDepth`. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no committed cash/NAV band for an auction strategy, and the unsold-loss arm (F-02) cannot be scored.
- **Fix:** add an `auction_reserve` driver publishing both arms' cash, ledger and NAV deltas and verify them in `scripts/check-reference-year.ts`.

## F-08 — Info (works) — bid/fee/deduction chain is live

- **Evidence:** `auctionSale` has one production caller at `src/farmbench/tools/livestock/registry-livestock-depth.ts:373` (others are tests); `auctionBidsFromPrice` at `:375`; `auctionFeeSchedule` at `:332`. `AUCTION_BASE_COMMISSION_BPS` (`src/farmbench/engine/livestock-processing.ts:28`) is consumed at `:180` → tool `:382` → `auctionSale` `:309` → `netCents` → cash at `registry-livestock-depth.ts:418-440`. [[lat.md/livestock#Dairy and processing]]
- **Effect:** the "advisory-only helper" suspicion is disproved for the bid/fee/deduction chain: prices, commission, shrink and yardage all reach realized cash.
- **Fix:** none; preserve these caller chains while fixing F-01–F-07 and re-pin the decomposition in a regression.

## F-09 — Info — probe availability

- **Evidence:** three `./node_modules/.bin/bun run farmbench run --seed 1` attempts failed before running with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/verify-run.ts"`; `/workspace/.tools/bun` was absent. No model provider was invoked and no result was fabricated.
- **Effect:** runtime evidence unavailable; findings rest on source-verified caller chains and the committed artifact.
- **Fix:** pin a reproducible seeded auction probe script and retry on a stable mount. [[lat.md/validity-evidence#Automated evidence assembly]]

## F-10 — Info (works) — operational plumbing

- **Evidence:** single `manage_livestock` registration (`src/farmbench/tools/livestock/livestock.ts:8-21`), dispatcher route (`src/farmbench/runner/dispatcher.ts#invokeToolCore`) → `manageLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:187`) → `manageLivestockDepth` (`:204`), fallback schema accepting `action` and auction keys (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`), real sale gates (`registry-livestock-depth.ts:309-314` and upstream), balanced posting (`ledger.ts#postLedgerEntry`), NAV fold (`src/farmbench/engine/scoring.ts#scoreFarmRun`), 1460-tick clock (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`). [[lat.md/simulation#Tick ordering]] [[lat.md/tool-domains#Result codes]]
- **Effect:** fixes can be local to F-01–F-07 rather than architectural.
- **Fix:** none.

## Resolved since v1

- **v1 F-03 (dishonest `ignoredArgs`)** is fixed: `registry-livestock-depth.ts:360-369` now reports an in-bounds `bidSpreadFraction` in `appliedArgs` and reserves `ignoredArgs` for out-of-range/clamped values. A residual caller-control concern is recorded as F-04 above.
- **v1 F-01 and F-02 were open in v1 and remain open** (Critical F-01/F-02 above) — they are not listed as resolved because the current source still has engine reserve 0.85 vs bids ≥0.92 and a no-op unsold branch.
- **v1 F-08/F-10 (verified working mechanics)** are re-verified at current lines `registry-livestock-depth.ts:373-440` and recorded as F-08/F-10 above.

## Recommended fix order

1. **F-01, F-02** — make a below-reserve auction reachable and post a real observable loss; the persona cannot pass without these.
2. **F-03** — expose the auction action, quote and reserve/fee guidance through observation, tool description and an `auction_quote` read.
3. **F-04, F-05** — settle caller-spread governance and transport mortality/shrink; echo all welfare fields.
4. **F-06, F-07** — update buyer standing on auctions and publish an auction-reserve season counterfactual.
5. **F-08–F-10** — preserve the verified working mechanics and probe harness; re-run the seeded pair after the fixes.
