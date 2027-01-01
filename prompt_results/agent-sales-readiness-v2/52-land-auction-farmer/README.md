# Prompt: The land-auction farmer

Audit of `prompts/sales-prompts/52-land-auction-farmer.md` — can an agent run
the land-auction loop (listing → soil/cycle reserve → deterministic neighbour
bids → sealed-bid clearing → cash/parcel/lease settlement) over a season?
Re-derived from the current tree on 2026-12-29 with fixed-seed (`--seed 1`)
dispatcher probes.

## Verdict

**Post-fix: all 14 findings are implemented and verified.** The defects below
were fixed in the current tree and re-checked with the new fixed-seed probe
`probes/probe-fixes.seed1.ts` and `tests/unit/land-auction-fixes.test.ts`.
Land auctions now surface in `get_observation` (compact `sales.landAuctions`
row, `bid_on_land_auction` opportunity and catalog `auction_close` deadlines),
rent reserves follow the soil/commodity-cycle quote without a band clamp, sale
lots gate honestly on the catalog land value, already-held parcels are never
listed, below-reserve bids report the right authority, unbid catalog lots close
with a notice and do not re-arm in later years, sale neighbour bids are capped
at book value, fractional bids are rejected, and a rent win records the
landlord's standing and accrues the unpaid installment. See the "Implementation
status" table in `findings-and-fixes.md` and the post-fix section in
`verification.md`. The original audit verdict and evidence are kept below
intact.

### Original audit verdict (pre-fix)

**Works with high-severity defects.** The core auction loop is real and live
through the public dispatcher: `get_land_auctions` and `bid_on_land_auction`
are both registered in `landAuctionsToolEntries`, the reserve gate rejects
below-reserve bids, deterministic neighbour bids feed `settleLeaseAuction`, a
winning rent bid creates a lease + parcel + field and posts the first rent
installment to cash / `accounts_payable`, and a winning sale bid buys the
parcel for cash + 2% closing with a NAV mark capped at cash paid.

The suspected "advisory seam" is **refuted for rent lots and confirmed for sale
lots**: `leaseAuctionReserveCentsPerAcre` and `neighbourAuctionBids` are live
callers of clearing (`bid_on_land_auction` → `settleLeaseAuction`), but:

- **`buildObservation` does not surface land auctions at all (High).** The
  `sales.auctions.land` slice is built only from `state.landAuctions.lots`,
  which is never initialised in the opening state (probe: `salesKeys` has no
  `auctions`, `opportunities` has no auction entry, no `auction_close` deadline).
  An agent must already know `get_land_auctions` / `bid_on_land_auction` exist.
- **Soil and commodity cycle do not determine the rent-auction gate (High).**
  `rentAuctionReserveCentsPerAcre` clamps the engine quote into the published
  cash-rent band (24,500–33,000c/ac). On seed 1 the engine quotes are 8,922
  (C), 17,805 (A) and 24,371 (A+), so the advertised and gating reserve
  collapses to the same 24,500 for three of the four rent lots.
- **Sale lots ignore the engine reserve (Medium).** The gate is the catalog
  `reserve_price_cents` (`gateReserveSource: "catalog_reserve"`) while the
  soil/cycle quote is published beside it as `engineReserveCentsPerAcre`.
- **`auction_home_place_rent` is permanently unreachable (Medium).** The
  opening state already leases `home_place_40`, so the bid returns
  `ALREADY_HELD`.
- **The below-reserve branch is inert for rent lots (Medium).** A bid below
  24,500 is rejected first by the cash-rent band check (`VALIDATION_ERROR`).
- **The `AUCTION_BELOW_RESERVE` message is misleading for sale lots (Medium).**
  It reports `rejectionCode: "BID_BELOW_ENGINE_RESERVE"` while the gate is the
  catalog reserve.
- **The full 365-day season was not run (gap).** The seeded tick loop is too
  slow (~0.4 s/tick in this container, >100 ticks exceeded the probe budget),
  so a 3-day post-win persistence loop is the recorded evidence and the full
  year is a recorded blocker.

## Evidence summary

| Stage | Check | Result | Class |
|---|---|---|---|
| 1 | `buildObservation` surfaces land auctions | **Fail** — `sales.auctions` absent, no opportunity, no deadline | runtime-probed (seed 1) |
| 2 | `get_land_auctions` reachable through dispatcher | Pass — `OK`, 6 catalog lots with reserve, soil, neighbour bids | runtime-probed (seed 1) |
| 2 | `bid_on_land_auction` exposed and reachable | Pass — registered order 107, domain `leases`, phase `M/A/E` | runtime-probed (seed 1) |
| 3 | Soil and cycle determine the reserve | **Partial/Fail** — engine quote varies (8,922 / 17,805 / 24,371), gate clamps to 24,500 | runtime-probed (seed 1) |
| 3 | Sale-lot reserve derived from soil/cycle | **Fail** — gate is catalog `reserve_price_cents` | runtime-probed (seed 1) |
| 4 | Neighbour bids deterministic under seed 1 | Pass — identical across calls and sessions (`neighbour-hansen` 26,563) | runtime-probed (seed 1) |
| 4 | Neighbour bids consumed by clearing | Pass — `settleLeaseAuction` compares agent bid with top neighbour | runtime-probed (seed 1) |
| 5 | Rent win posts cash and mutates lease/parcel/field | Pass — cash −2,160,000; `LEASE-1`; parcel `leased`; field `F-002` | runtime-probed (seed 1) |
| 5 | Sale win posts cash + closing costs and parcel | Pass — paid 7,102,301, parcel owned at 6,426,000 | runtime-probed (seed 1) |
| 5 | First installment posts once and persists | Pass — rent balance 2,160,000 after 3 further days | runtime-probed (seed 1) |
| 6 | Caller-supplied price rejected | Pass — schema `must NOT have additional properties` | runtime-probed (seed 1) |
| 7 | Below-reserve sale bid fails without mutation | Pass — `AUCTION_BELOW_RESERVE`, state unchanged | runtime-probed (seed 1) |
| 7 | Below-reserve rent bid fails explicitly | **Fail** — `VALIDATION_ERROR` band check pre-empts it | runtime-probed (seed 1) |
| 8 | Value lands in cash/ledger/NAV | Pass — cash, `rent`, `land`, NAV all move | runtime-probed (seed 1) |
| 8 | Full 365-day season | **Not run** — recorded as a blocker | gap |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-auction-tools.md](stage-2-auction-tools.md)
- [stage-3-reserve-derivation.md](stage-3-reserve-derivation.md)
- [stage-4-neighbour-bids.md](stage-4-neighbour-bids.md)
- [stage-5-sealed-bid-clearing.md](stage-5-sealed-bid-clearing.md)
- [stage-6-caller-price.md](stage-6-caller-price.md)
- [stage-7-reserve-failure.md](stage-7-reserve-failure.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)

## Probes

Fixed-seed (`--seed 1`) dispatcher probes live in `probes/`:

- `probe-land-auction.seed1.ts` — orientation, listing, reserve derivation,
  neighbour-bid determinism, caller-price rejection.
- `probe-clearing-settlement.seed1.ts` — below-reserve sale bid, rent win,
  sale win, observation after win, determinism, repeat bid.
- `probe-postwin.seed1.ts` — post-win persistence across 3 days and the
  cash-starved first-installment payable branch.
- `probe-rejections.seed1.ts` — not-open, unknown, below-reserve, below-band,
  outbid, already-held and fractional bid paths.

## Method

- Evidence classes: `runtime-probed` for every stage probe listed above,
  `source-verified` for the caller-chain claims.
- Every cited `src/...ts#symbol` was checked against the current tree.
- The 365-day tick loop was capped (see `stage-8-settlement-evidence.md`);
  the gap is recorded as a finding rather than silently omitted.

