# Stage 10: Resale, auction and NAV value

**Stage verdict: Fully functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` each once |
| Reachable | PASS | phases M/A/E; lien, in-use and leased gates before any cash move |
| Executed | PASS | engine-derived quote and settlement, not caller price |
| Effective | PASS | cash, receivable/ledger, machine removal and NAV post from persisted truth |
| Observable and recoverable | PASS | quote/commission/transport/gain/loss in result; `SALE_REQUIRES_LIEN_RELEASE`, `AUCTION_CLOSED`, `reserve_not_met` codes |
| Settled and durable | PASS | once-keyed postings; listing closed on sale; NAV bucket sums resale |
| Repeatable and economical | NOT VERIFIED | no fixed-seed sale/auction run executed |

## Complete trace

- **Public tool/action and schema.** `sell_machine {machineId}` with price-like keys echoed in `ignoredArgs`; `list_machine_auction {machineId, reservePriceCents?}` (reserve is a seller floor, not a price); `settle_machine_auction {listingId}`; `relist_machine_auction {listingId, reservePriceCents?}`.
- **Registration/availability.** `machineryToolEntries` (sell order 45), `auctionToolEntries` (list/settle/relist 45.5–45.7). Each name once.
- **Handler.** `sell_machine` checks `leased`, `lienSaleGuard`, `boundMachineIds`, then `grossCents = machineSaleQuoteCents(machine, clock)` (realistic resale: condition, hours/age, 0.75 haircut), `auctionSettlement(gross)` nets 3% commission and 15,000¢ transport, computes book value/gain/loss, posts one balanced ledger entry, removes the machine and closes listings. Auction settlement uses `auctionRealisedGrossCents` (book × condition × hours × age, age depreciation 4%/yr floored at 0.4, ±10% seeded noise on `machinery.auction`), `auctionHammerWithReserve`, and `auctionSettlement`; a failed reserve posts the 7,500¢ fee once at settlement, and `relist_machine_auction` never charges it again.
- **Engine mutation.** `sellMachine` (with `cashAlreadyPosted`) filters the machine from `machinery.machines`; listing state moves open→not_sold→relisted/sold; `closeMachineAuctionListings` prevents a stale listing. `lienSaleGuard` reads `programsState.applications`; leased kit is barred from auction.
- **Scheduler/Night caller.** Sale/auction are synchronous tool actions; no Night dependency. `repossessExpiredLeases` runs Night for leased kit.
- **Persisted state/invariants.** `machinery.machines`, `programsState.applications` (auction/listing markers), `ledger`, `finance.cashCents`, `accountBalanceCents(ledger,'equipment')`. Invariants keep ledger/NAV parity and unique ids.
- **Observation/alert.** `get_machinery_status` publishes `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `estimatedAgeYears`, `catalogResaleAnchorCents`. `get_nav_breakdown` reconciles the machinery bucket. The observation auction mark books from `machineBookValueCents` (purchase cost when stamped), which may differ from the settled hammer — documented in `lat.md/scoring.md`.
- **Ledger/NAV settlement.** One balanced posting per sale; cash debit `cash`/credit `equipment` with gain/loss balancing; NAV `machinery` bucket sums `resaleValueCents`; forced-liquidation haircut 0.75 for machinery (`FORCED_LIQUIDATION_HAIRCUTS`).

## Entity-specific checks

- Commission 3% (`AUCTION_COMMISSION_RATE=0.03`), transport 15,000¢ (`AUCTION_TRANSPORT_CENTS`), depreciation 4%/yr to floor 0.4 (`AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR`), ±10% noise (`AUCTION_MARKET_NOISE_PCT`), relist 7,500¢ (`AUCTION_RELIST_COST_CENTS`) — all verified.
- No buyer can supply a price for an installed asset: price-like keys are filtered/echoed; `auctionRealisedGrossCents` and `auctionSettlement` are the only authorities; liened assets refuse until release.
- **PV-06:** `sell_machine`'s lien refusal always names `release_lien` rather than branching to `pay_off_lien` before payoff — a Low drift in the enabling hint, not a settlement defect.

## Findings

- PV-06 (Low) — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
