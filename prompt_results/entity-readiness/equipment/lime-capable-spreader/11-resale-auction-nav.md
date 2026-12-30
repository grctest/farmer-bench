# Stage 11 — Resale, auction and NAV

**Status: Fully functional (source-verified).** All three outlets price from one
condition/hours/options truth and the asset or its proceeds count once.

## Private sale

- `sell_machine` (`src/farmbench/tools/registry/machinery.ts`, order 45, phase
  `M/A/E`): `grossCents = machineSaleQuoteCents(machine, state.clock)` =
  `realisticResaleValueCents(machine, condition, asOf)` (condition once, hours
  wear/age, 0.25 used-sale haircut), then `auctionSettlement(gross)` nets
  `AUCTION_COMMISSION_RATE = 0.03` and `AUCTION_TRANSPORT_CENTS = 15_000`.
- Caller price labels are ignored and echoed in `ignoredArgs`. Refusals:
  `UNKNOWN_MACHINE`, `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`,
  `MACHINE_IN_USE`, herd references, sprayer residue — all before any mutation.
- Posts one balanced entry (`cash` debit, `equipment` credit, gain/loss), then
  `sellMachine` removes the asset with `cashAlreadyPosted: true` (no double
  cash) and closes any open auction listing. Scoring's machinery bucket
  (`scoring.ts`, `state.machinery.machines.reduce(... resaleValueCents)`) no
  longer sees the machine, so it is either the asset or the proceeds, never both.

## Auction

- `list_machine_auction` (order 45.5) creates an open listing with optional
  reserve. Live-listing concurrency cap `FOUNDATION_BOUNDS.maxMachineAuctions`.
  Leased kit and in-use machines refused before listing.
- `settle_machine_auction` (order 45.6): `machineryAuctionQuoteFor` draws
  `auctionRealisedGrossCents` from the `machinery.auction` RNG stream
  (`seed`, day, year, machineId):
  - value = `appraisalResaleCents(appraisal = book × condition, engineHours,
    ageYears, 0.25 haircut)`;
  - age years derived from acquisition date when stamped, else the hours proxy
    (1,000 h/yr);
  - noise `±AUCTION_MARKET_NOISE_PCT = 0.1` (±10%);
  - `grossCents` is capped at `navMarkCents × 1.1` so noise cannot outrun NAV;
  - `auctionSettlement`: 3% commission + 15,000¢ transport.
  - Reserve failure: posts `AUCTION_RELIST_COST_CENTS = 7_500` once (once key
    `auction-failed-fee:<listingId>`), marks `not_sold`, sets `relistCostCents`;
    `relist_machine_auction` (order 45.7) does not charge again.
- A sold auction posts the same cash/equipment/gain/loss entry once and removes
  the machine.

## NAV and scoring

- `collectRawSums` adds each `machine.resaleValueCents` (recomputed at every
  condition write, and via `withRecomputedResale`) into the machinery NAV bucket;
  `scoreFarmRun` includes `machinery` in holding NAV and in the forced-liquidation
  basis. Leased machines carry `resaleValueCents: 0`.
- Factory options are reflected because `fullConditionValueCents` is the
  purchase cost including options (or `purchase_price_cents` for used), so
  condition-scaled resale includes the option value.
- `assertStateInvariants` (post-invoke in dispatcher) holds: no duplicate asset,
  no negative cash from a sale.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, `get_machinery_status` | source-verified |
| Reachable | phases `M/A/E`; reserve and concurrency gates | source-verified |
| Executed | quote → ledger post → `sellMachine`/machine removal; auction `machinery.auction` draw | source-verified |
| Effective | condition/hours/options drive price; ±10% noise bounded by NAV cap; 3% + 15,000¢ fees | source-verified |
| Observable | return echoes gross, commission, transport, proceeds, gain/loss, noise, reserve status | source-verified |
| Settled | one balanced ledger post; `closeMachineAuctionListings`; NAV counts the asset or proceeds | source-verified |
| Repeatable | seeded auction draw; once-keyed failed-sale fee | source-verified |

## Source-derived arithmetic (illustrative, not a run)

New bare spreader, 100% condition, 0 h: `resaleValueAtCondition = 2,400,000`,
then `appraisalResaleCents` applies `wear 0`, `aging 0`, 0.25 haircut →
**1,800,000¢** gross. Immediate private sale nets 1,800,000 − 3% (54,000) −
15,000 = **1,731,000¢**, below the 2,400,000¢ purchase price (a 669,000¢ round
trip loss, by design; plus the 60,000¢ kit if fitted).

Used spreader at condition 58 / 2,000 h: condition-scaled appraisal =
2,400,000 × 0.58 = 1,392,000; wear `min(0.6, 2000/5000)=0.4`,
`aging 0`, then 0.25 haircut → 1,392,000 × 0.6 × 0.75 = **626,400¢**. This
confirms the used purchase (1,260,000¢) starts underwater to resale, as intended.

## Trace

- `sell_machine` → `machineSaleQuoteCents` → `auctionSettlement` → `applyEffects`
  post → `sellMachine` → `closeMachineAuctionListings`.
- `settle_machine_auction` → `machineryAuctionQuoteFor` →
  `auctionRealisedGrossCents` → `auctionSettlement` → `applyEffects` → machine
  removal; failed reserve → once-keyed 7,500¢ post.
- `scoring.ts#collectRawSums` machinery bucket → `assembleNav` →
  `scoreFarmRun`.
