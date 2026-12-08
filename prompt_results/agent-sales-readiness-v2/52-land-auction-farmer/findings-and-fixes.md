# Findings and fixes - land auction

No Critical or High findings.

## LA-1 - Neighbour bids are seed-independent
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/lease-engine.ts#neighbourAuctionBids` (`lease-engine.ts:807-869`); no seed parameter.
- **Why it matters:** the persona expects deterministic-but-seeded bids under `--seed 1`. Bids are deterministic from neighbour id/standing/distance, so different seeds give identical competition. This is defensible (stable competitors) but means the seed cannot be used to explore auction outcomes.
- **Exact fix:** document that neighbour bids are state-derived, not seed-derived; if seed variance is wanted, add the run seed to `stableUnitInterval` input.
- **Regression scenarios:** positive - same state gives the same bids. Negative - changing only the seed does not change bids today.
- Re-verified: `neighbourAuctionBids` (`lease-engine.ts:820-869`) has no seed input; appetite is `stableUnitInterval(neighbour.id)` (`:847`) and it is consumed by `settleLeaseAuction` (`:900-907`) (source-verified). Deterministic by design per the doc comment (`:816-819`).

## LA-2 (Medium, corrected) - Soil/commodity reserve only gates rent/renewal lots
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/land-auctions.ts:300-316`; `lease-engine.ts:769-791`.
- **Why it matters:** for a land *sale* the reserve is `definition.reserve_price_cents ?? opening_bid`, while `engineReserveCentsPerAcre` is only reported. The persona's "derive a reserve from soil and commodity cycle" does not apply to sale lots, so an agent may misjudge the clearing threshold.
- **Exact fix:** either use the engine reserve for sale lots too, or label the field clearly as advisory for sales and expose the actual catalog reserve as the gate.
- **Regression scenarios:** positive - the reserve used for the reserve check is the one published as authoritative. Negative - a sale lot's `engineReserveCentsPerAcre` differing from `reserveCents` must not be presented as the gate.
- Correction (enhancement pass): the mismatch is confirmed and extends to field semantics. `get_land_auctions` always reports the soil/cycle formula as `engineReserveCentsPerAcre` (`land-auctions.ts:173-183,202-204`), but `bid_on_land_auction` reports `engineQuoteCentsPerAcre` = catalog reserve / acres for a sale lot with a catalog reserve (`:310-316`), and uses the catalog total reserve as the gate (`:307-309`). The same-looking field therefore means different things in the two tools. Re-verified: `land-auctions.ts:93-115,173-183,297-316`, `lease-engine.ts:769-791` (source-verified).

## LA-3 - `bidCents` unit differs between rent and sale
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `land-auctions.ts:322-337` (parsing), `:453` (rent `annualRentCentsPerAcre: bidCents`), `:509` (sale `priceCents = bidCents`).
- **Why it matters:** the same argument is per-acre for a rent lot and total cents for a sale lot. An agent that reuses a per-acre figure on a sale lot overpays by `acres`, or underbids. The response reports `annualRentCentsPerAcre` for rent and `priceCents` for sale, but the input is ambiguous.
- **Exact fix:** split into `bidCentsPerAcre` (rent) and `bidTotalCents` (sale), or add an explicit `bidUnit` field validated against `definition.kind`.
- **Regression scenarios:** positive - a per-acre bid on a rent lot yields `annualRentCents = bid * acres`. Negative - passing a per-acre figure to a sale lot is rejected or clearly re-interpreted, not silently treated as a total.
- Re-verified: parsing `land-auctions.ts:322-337`; rent uses `annualRentCentsPerAcre: bidCents` (`:453`); sale uses `priceCents = Math.round(bidCents)` (`:509`) (source-verified). The reserve and neighbour comparisons consume the same raw number in both branches (`:369-375`), so the ambiguity is in the caller-facing unit, not in the comparison.

## LA-4 - Failed bid still writes the last-auction audit stamp
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `land-auctions.ts:338-362,397-420`.
- **Why it matters:** the prompt expects "does not mutate state". The stamp is harmless but contradicts a strict no-mutation claim and could affect any logic that reads `lastAuctionDay`.
- **Exact fix:** either document the audit stamp as intentional or write it only on success.
- **Regression scenarios:** positive - a failed bid leaves `lastAuctionDay` unchanged. Negative - a successful bid stamps it.
- Re-verified: `rejectedState` stamps `lastAuctionYearIndex`/`lastAuctionDay` at `land-auctions.ts:338-345` and is returned on both `AUCTION_BELOW_RESERVE` (`:346-362`) and `AUCTION_OUTBID` (`:397-420`) (source-verified).

## LA-5 - Neighbour bids are not disclosed before bidding
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `observe-views.ts:1016-1035` (no neighbour bid field); bids computed only in `bid_on_land_auction` (`land-auctions.ts:363-375`).
- **Why it matters:** the persona is told to "inspect deterministic neighbour bids" before bidding, but they are only visible in the result payload, after the bid. Because bids are deterministic, an agent could dry-run, but no preview is surfaced.
- **Exact fix:** include the deterministic neighbour bid list (or top bid) in the `auctions.land` observation slice.
- **Regression scenarios:** positive - the observation shows the same top neighbour bid that clearing uses. Negative - with no neighbours the list is empty and the agent still wins at reserve.
- Re-verified: `observe-views.ts:1016-1035` returns lot fields without any neighbour bid; bids are computed only inside the bid handler (`land-auctions.ts:363-375`) (source-verified). Worse, the observation slice never shows catalog lots at all - see NEW-01.

## New findings (enhancement pass)

## NEW-01 - `buildObservation` never surfaces catalog land-auction lots
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `observe-views.ts:982-985` filters `state.landAuctions?.lots` to `status === 'open'`; catalog lots are merged only inside `get_land_auctions` (`land-auctions.ts:129-210`) and never written to state; the only writers of `landAuctions.lots` are a win (`land-auctions.ts:478-483,566-571`) and the Night closure pass (`financial-lifecycle.ts:364-381`), both non-open statuses.
- **Why it matters:** on a fresh run the `auctions.land` slice is empty, so the persona "reads the auction listing" from observation is impossible - it must know to call `get_land_auctions` explicitly. The original stage-1 claim "Open land lots surfaced" is materially misleading: the filter is real but no open catalog lot ever reaches it.
- **Exact fix:** merge catalog lots (with the same status/window logic as `get_land_auctions`) into the observation slice, or drop the slice and advertise `get_land_auctions` as the enabling tool.
- **Regression scenarios:** positive - a fresh standard opening shows the catalog lots with `enablingTool: 'bid_on_land_auction'`. Negative - a won lot is not shown as open.

## NEW-02 - Lots that have not opened yet are labelled `open`
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `land-auctions.ts:73-91` - `auctionWindowCode` returns `AUCTION_NOT_OPEN` before `opens_day`, but `catalogLotStatus` maps everything except `AUCTION_CLOSED` to `'open'`.
- **Why it matters:** observation and `get_land_auctions` advertise a not-yet-open lot as open (with `daysUntilClose`), while `bid_on_land_auction` refuses with `AUCTION_NOT_OPEN` (`:264-279`). An agent can plan a bid that cannot execute.
- **Exact fix:** add a `not_open` status (or an `opensDay`/`isOpen` field) and keep the gate code identical to the bid tool's.
- **Regression scenarios:** positive - before `opens_day` the lot reports `not_open`; negative - within the window it reports `open`.

## Enhancement pass summary
- LA-1: Confirmed (Low) - neighbour bids are state-derived, seed-independent by design.
- LA-2: Corrected (Medium) - sale lots gate on catalog reserve and the two tools disagree on what `engine*CentsPerAcre` means.
- LA-3: Confirmed (Medium) - `bidCents` is per-acre for rent, total for sale.
- LA-4: Confirmed (Low) - failed bid writes the audit stamp.
- LA-5: Confirmed (Low) - neighbour bids not disclosed pre-bid (and catalog lots not observed at all).
- New: NEW-01 (Medium), NEW-02 (Low).
- Fix review: LA-1 valid (document) or optional; LA-2 needs improvement (also align the `engine*CentsPerAcre` fields between `get_land_auctions` and `bid_on_land_auction`); LA-3 valid; LA-4 valid; LA-5 needs improvement (surface catalog lots first - NEW-01); NEW-01/NEW-02 as stated.
- Counts: 4 confirmed / 1 corrected / 0 invalidated / 2 new.
