# 52 - The land-auction farmer

Audit of one narrow sales/valuation lens: **reserve from soil and commodity cycle, deterministic neighbour bids, sealed-bid clearing** over a full 365-day season, played through the public tool surface by an AI agent.

- Prompt: `prompts/sales-prompts/52-land-auction-farmer.md`
- Codebase: FarmBench at `/workspace/farmer-bench`
- Design docs read: every non-test `lat.md/*.md` page plus `README.md` (focus: `lat.md/land-water.md`, `lat.md/events-markets.md`, `lat.md/catalog-domains.md`)
- Probe convention: fixed seed `1`, dispatcher calls only, no phase advance. The operator forbade the test suite for compute reasons, so no `bun test`/golden run was executed; three lightweight dispatcher/helper probes were run instead.

Evidence labels used below: **source-verified** (file/symbol + live-caller chain), **runtime-probed** (seed `1` dispatcher call, observed result quoted), **committed-artifact**, **historical**.

## Verdict

**PARTIAL - the sale lot path works end-to-end; the rent/renewal path does not carry value through rent in a 365-day season, and the auction orientation surface is structurally dead.**

What is real:

- `get_land_auctions` and `bid_on_land_auction` are registered, phase-correct and reachable through the dispatcher (`runtime-probed`).
- A **sale** win posts a balanced ledger entry (land debit / cash credit), adds an owned parcel with a market value, and materializes a plantable field (`land-auctions.ts:575-668`).
- Neighbour bids are deterministic and are consumed by clearing: a bid at the catalog reserve is `OUTBID` when the top neighbour is higher (`runtime-probed`, probe 3).
- A bid below the gate reserve returns `AUCTION_BELOW_RESERVE` with the input state unchanged; an outbid bid returns `AUCTION_OUTBID` with the input state unchanged (`land-auctions.ts:404-422`, `457-484`).
- Caller price keys are echoed in `ignoredArgs`; the engine reserve and the NAV mark are engine-derived (`land-auctions.ts:381-385`, `589-600`).

What is broken or missing:

1. **Rent wins settle nothing in-horizon.** The lease branch posts no cash and the lease rent only charges on days 1 and 215 (`lease-engine.ts:41`, `obligations-night.ts:393-499`). The auction window is days 250-265, so no rent is ever due in the run, and the NAV rent liability is zero once both due days are past (`scoring.ts:1523-1585`; probe 2 confirms `remainingAtDay250 = 0`). Four of six catalog lots are rent.
2. **The rent bid is unbounded and unrounded.** No cash check, no `clampLeaseRentPerAcreCents` (the band every other lease creator uses), no integer check (`land-auctions.ts:494-572` vs `leases.ts:427-430`). A fractional per-acre bid can throw `RangeError` out of `createLeaseAgreement` (classified `HARNESS_ERROR`) or persist a fractional `currentBidCents` that fails the next invariant sweep.
3. **Auction orientation is dead.** No writer ever persists a lot with status `open` (only `won`), so `SalesObservation.auctions.land` and the `auction_close` deadline never fire (`observe-views.ts:1496-1550`, `observe-alerts.ts:1085-1096`, `land-auctions.ts:545,640`).
4. **The soil/cycle reserve gates rent lots only.** Sale lots gate on the catalog reserve; `engineReserveCentsPerAcre` is display-only there (`land-auctions.ts:369-380`).
5. **Unit-label drift for sale lots.** The preview publishes the top neighbour bid per acre; the clearing helper returns the same bid as a total, under a field named `...CentsPerAcre` (`land-auctions.ts:258-263` vs `lease-engine.ts:900-905`; probe 3: `198,944` vs `6,963,037`).
6. **`auction_home_place_rent` is permanently unbid-able** because the starting lease already holds `home_place_40` (`scenario.ts:576-584`, `land-auctions.ts:352-358`).

Full severity-ranked list: [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | broken: auction observation/deadline slice unreachable |
| 2 Auction tools | [stage-2-auction-tools.md](stage-2-auction-tools.md) | works: read + bid/settle exposed; duplicate renegotiation writer |
| 3 Reserve derivation | [stage-3-reserve-derivation.md](stage-3-reserve-derivation.md) | partial: gates rent lots, display-only for sale lots |
| 4 Neighbour bids | [stage-4-neighbour-bids.md](stage-4-neighbour-bids.md) | works: deterministic and consumed; seed-independent |
| 5 Sealed-bid clearing | [stage-5-sealed-bid-clearing.md](stage-5-sealed-bid-clearing.md) | sale works; rent is state-only in-year |
| 6 Caller price | [stage-6-caller-price.md](stage-6-caller-price.md) | works with echo caveat |
| 7 Reserve failure | [stage-7-reserve-failure.md](stage-7-reserve-failure.md) | works: explicit refusal, no mutation |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | sale yes; rent no (cosmetic in-year) |

## Probes run (seed 1)

| Probe | Calls | Key observation |
|---|---|---|
| 1 (`land-auction-probe.ts`) | `get_land_auctions`, `bid_on_land_auction` before window, unknown lot | 6 lots returned; all `AUCTION_NOT_OPEN` with `daysUntilClose: 0`; bid returns `AUCTION_NOT_OPEN`; unknown id returns `UNKNOWN_AUCTION` |
| 2 (`land-auction-probe2.ts`) | `create_lease hill_quarter_160`; pure lease rent math | direct lease = 24,500 c/ac (band-clamped) vs auction engine reserve 8,922 c/ac; remaining rent at day 250 = 0 |
| 3 (`land-auction-probe3.ts`) | `settleLeaseAuction` with the live neighbours and the sale reserve | top neighbour = 6,963,037 (total scale) vs 198,944/acre in the preview; agent at reserve is `OUTBID` |

## Sources cited most

`src/farmbench/tools/registry/land-auctions.ts`, `src/farmbench/engine/lease-engine.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/scenario.ts`, `src/farmbench/tools/registry/leases.ts`, `src/farmbench/tools/registry/community.ts`, `src/farmbench/engine/financial-lifecycle.ts`.
