# Stage 10 — Resale, auction and NAV

**Status: pass.** Evidence class: `source-verified`.

## Resale

- `resaleValueAtCondition` (`src/farmbench/engine/machinery.ts:493`) prices
  `fullConditionValueCents × condition / 100`.
- `withRecomputedResale` (`machinery.ts:550`) calls `realisticResaleValueCents`
  (`machinery.ts:569`), which applies `appraisalResaleCents` (condition once,
  engine-hours depreciation, `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25`) and returns
  0 for a leased machine.
- The tank carries `acquisitionYearIndex`/`acquisitionDay` so its calendar age
  counts (a drained idle cooler still ages).

## Auction and sale

- `auctionRealisedGrossCents` (`src/farmbench/engine/machinery.ts:2058`) applies
  account age/hours depreciation (`AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`,
  floor 0.4 at `machinery.ts:1912-1914`), the used haircut, and a ±10% seeded
  noise band (`AUCTION_MARKET_NOISE_PCT = 0.1`) over the
  `machinery.auction` RNG stream.
- `auctionSettlement` (`machinery.ts:2218`) charges 3% commission
  (`AUCTION_COMMISSION_RATE`) and 15,000¢ transport (`AUCTION_TRANSPORT_CENTS`).
- Failed reserves post one flat `AUCTION_RELIST_COST_CENTS = 7,500` and relisting
  never charges it again (`machinery-auction.ts:399-440`).
- `sell_machine` (`registry/machinery.ts:1503`) refuses leased kit
  (`LEASED_MACHINE`) and a herd-bound tank (`MACHINE_IN_USE`), prices from
  `machineSaleQuoteCents`, and posts cash + equipment + gain/loss entries once.
- `auctionToolEntries` exposes `list_machine_auction`, `settle_machine_auction`
  and `relist_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts`).

## NAV and lease return

- `scoreFarmRun` → `collectRawSums`
  (`src/farmbench/engine/scoring.ts:852-864`) sums
  `state.machinery.machines.resaleValueCents`; the tank's resale is a machine
  line in `NavBreakdown.machinery` and is included in the total NAV identity.
- `repossessExpiredLeases` (`machinery-system.ts:1704`) removes the asset at
  expiry and emits `LEASE_EXPIRED`; a leased tank has `resaleValueCents: 0` and
  `purchaseCostCents: 0`, so removing it changes no asset value.
- Selling removes the tank from the fleet and the ledger credits the `equipment`
  book value; a sale cannot post twice because the asset is gone from
  `state.machinery.machines`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`. |
| Reachable | Pass | Delivered, unbound, non-leased tank. |
| Executed | Pass | Sale/auction handlers validate, quote, post once. |
| Effective | Pass | Condition/hours/age move gross; 3% + transport + haircut reduce net. |
| Observable | Pass | Response returns gross, commission, transport, book, gain/loss, noise. |
| Recoverable | Pass | `not_sold` relist path; rejected reserve posts 7,500¢ once. |
| Settled | Pass | Included in NAV, no double post, lease return leaves zero book. |

## Finding

- **F-TANK-04 (Medium):** the lease-return path removes the tank but leaves
  `herd.tankMachineId` dangling; an agent that does not buy another tank is
  stuck at `COOLER_UNAVAILABLE` with no unbind.
