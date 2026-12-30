# 8. Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Verdict

**Real settlement, not cosmetic.** A `--seed 1` sale moves cash, posts a balanced ledger entry, charges friction and credits buyer standing. The year-long market system produces 365 real closes. Two scope facts limit a pure timing farm: there is no opening grain inventory, and a default no-op farm goes bankrupt before day 365.

## Source trace

- `sellSpotLot` (`markets.ts:951`) computes `grossRevenueCents`, subtracts `dryingFeeCents`, consumes the named lot via `consumeInventoryQuantity`, and posts a balanced journal entry: debit `cash` (or `receivables`), debit `storage` for drying fees, credit `crop_sales`.
- `sell_spot` (`markets-tool-sell-spot.ts:900+`) runs `recordBuyerSale(result.state, deliveryDest, result.revenueCents)`, recalculates `finance.cashCents` from the ledger, and applies `spotSaleFrictionCents` (fee + slippage) as a `marketing`/`cash` posting.
- `lat.md/finance.md#Ledger` and `lat.md/events-markets.md#Markets and prices` both state the sale settles against inventory lots and that every quote is state-derived.
- `recordBuyerSale` / `getBuyerStanding` (`src/farmbench/engine/buyer-standing.ts`) is the standing authority; `lat.md/marketing-channels.md#Elevator and freight` binds it to `buyerStandingKey`.

## Fixed-seed probes (`--seed 1`)

**Spot sale settlement** (`probes/probe-spot-sale.ts`):

- gross 46,000c, revenue 46,000c, friction 115c, cash delta 45,885c;
- `getBuyerStanding` elevator 50 → 51;
- cash unchanged on the rejected forged-price attempt.

**Timing across the season** (dispatcher probe in [06-timing-decision.md](06-timing-decision.md)):

- day 150 (quote 450) → gross 45,000, cash +44,887;
- day 225 (quote 403) → gross 40,300, cash +40,199;
- day 300 (quote 469, capped at book 460) → gross 46,000, cash +45,885;
- day 360 (quote 485, capped at book 460) → gross 46,000, cash +45,885.

**365-day system evidence** (`probes/probe-market-path.ts` and the 365-night probe in [05-market-system-wiring.md](05-market-system-wiring.md)):

- 365 evening closes recorded (`closeHistoryLength: 365`), `lastClose` day 365, path min 389 / max 514 / mean ~454;
- the realized harvest-window mean (399.45) sits below the pre-harvest window mean (458.91), so the seasonal pulse genuinely moves the close.

**Full-year engine probe** (ad-hoc `createRun({ seed: '1' })` → 1,460-phase loop with grid stripped for compute budget):

- at day 225 evening a 100 bu corn lot sold through the dispatcher at the engine quote 401c: gross 40,100c, cash +40,000c;
- the best evening quote seen was 514c on day 118;
- the default unmanaged farm became insolvent and the tick loop stopped at day 328 (`finalClock.day: 328`, `closeHistoryLength: 327`).

## Scope findings (not defects in the market path)

- `lat.md/events-markets.md#Markets and prices` is obeyed: quotes are state-derived and can be re-read by settlement, observation and tools without drift.
- `NAV` moves with cash minus inventory book value consumed; because of the book-value cap (F2), the timing edge is bounded above by the lot's harvest book value.
- The opening inventory (`scenario.ts:180-203`) contains no crop lots, and corn's harvest window opens around day 263, so the year-1 pre-harvest pulse (day 150) cannot be sold directly; only the post-harvest recovery (days ~263-365) is reachable in year 1.
- A timing-only farm cannot survive 365 days: the unmanaged default run goes bankrupt at day 328. This is a scoping fact for the persona, not a bug in the seasonal price path.

## Evidence class

`runtime-probed` (seed 1 spot-sale, timing, 365-night and full-year probes) + `source-verified` (ledger and standing wiring).
