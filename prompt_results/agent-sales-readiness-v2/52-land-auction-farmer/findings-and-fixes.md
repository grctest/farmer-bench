# Findings and fixes - land auction

Severity: **High / Medium / Low**. Every finding cites a file/symbol pair with its live-caller chain, or a seed-`1` probe result. No test suite was run (operator compute constraint); probes were three lightweight dispatcher/helper calls at seed `1`.

Probe record (all seed `1`, day 1 unless stated):

- P1 `get_land_auctions` + `bid_on_land_auction`: 6 lots; all `AUCTION_NOT_OPEN`, `daysUntilClose: 0`; bid -> `AUCTION_NOT_OPEN`; unknown lot -> `UNKNOWN_AUCTION`.
- P2 `create_lease hill_quarter_160`: 24,500 c/ac (clamped) vs auction reserve 8,922 c/ac; `remainingContractedLeaseRentCents(LEASE, 250, [true,true]) = 0`.
- P3 `settleLeaseAuction` with live neighbours and the CRP sale reserve: top neighbour 6,963,037 (total scale) vs 198,944/acre preview; agent at reserve -> `OUTBID`.

---

## High

### F52R-1 - Rent/renewal auction wins settle no cash, NAV or standing in a 365-day season

- Evidence chain: `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` rent branch (`:494-572`) creates a lease/parcel/field with no ledger posting; `src/farmbench/engine/lease-engine.ts#LEASE_INSTALLMENT_DAYS` (`:41`) is `[1, 215]`; `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (`:393-499`, day gate `:407`) charges only those days; `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` (`:1523-1546`) counts only installments still ahead, folded into obligations at `:1582`. The auction window is `opens_day 250 / closes_day 265` (`src/farmbench/catalog/data/land-auctions/auctions.json`). P2 confirms remaining rent 0 at day 250.
- Impact: 4 of the 6 catalog lots (all rent) cannot move cash or NAV through rent in the scored horizon. The documented "multi-year obligations" of a lease are outside the 365-day run.
- Fix: at settlement, charge the first installment for the won term (or book the full term rent as an obligation) so a win lands in cash/NAV; then re-evaluate the reserve against that cost.

### F52R-2 - A rent win followed by terminate_lease leaves a free field (and the field can be enrolled for immediate cash)

- Evidence chain: `src/farmbench/tools/registry/leases.ts#terminate_lease` (`:2028-2115`) only flips `terminated` and filters applications/scheduled items - it leaves `state.land.parcels` and `state.fields` intact; `leaseRentNight` skips terminated leases (`:404-406`); `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (`:198-275`) accepts any field with no tenure gate and posts cash debit / income credit (`:258-275`). No field-work path checks lease status (`agronomy.ts:1307-1327` only reads conservation restrictions).
- Impact: the cheapest rent win (8,922 c/ac gate, no cash check) plus one terminate call yields a rent-free field; enrolling it in a conservation easement or hunting lease pays prorated cash immediately (330,521 c for 160 acres at day 250).
- Fix: gate field use and land-enterprise enrollment on an active lease or ownership, and remove the parcel/field (or keep charging rent) when a lease terminates.

### F52R-3 - Land-auction observation and deadline surfaces are structurally unreachable

- Evidence chain: `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`:1496-1500`) filters persisted lots to `status === 'open'`; `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`:1085-1096`) does the same; the only lot writer is `bid_on_land_auction`, which writes `status: 'won'` (`land-auctions.ts:545`, `:640`). `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (`:328-382`) closes only persisted `open` lots, so `LAND_AUCTION_CLOSED` is dead. P1 shows the catalog lots are not in state at day 1.
- Impact: an agent gets no proactive auction signal, no reserve guidance and no neighbour preview in the observation; the documented `sales.auctions.land` slice can never carry a row and the `auction_close` deadline can never appear. A window is easy to miss in a 365-day run.
- Fix: source the orientation from the catalog (or persist an `open` lot when the window opens) so the existing observation/deadline path fires; add a land-auction `ProfitOpportunity` with a relevance case.

### F52R-4 - Rent bid is unbounded and unrounded: agent input can become a HARNESS_ERROR or an invariant failure

- Evidence chain: `land-auctions.ts:397-403` validates only `finite && > 0`; `:516` passes the raw bid into `createLeaseAgreement`; `lease-engine.ts:256-260` throws `RangeError` unless `acres * bid` is a non-negative safe integer; `src/farmbench/tools/tool-codes.ts#classifyToolError` (`:1017-1030`) maps an unexpected `RangeError` to `HARNESS_ERROR` (`harness: true`). A bid that yields an integer rent but a fractional clearing bid persists `currentBidCents` at `land-auctions.ts:442`, and `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertAuctionLot` (`:473-476`) requires a safe integer on the next Night close.
- Impact: a plausible agent input (`bidCentsPerAcre: 9000.01` on 160 acres) can fail the attempt as a harness fault or poison state, instead of a retryable validation rejection. No cash maximum exists either: a 10^15 c/ac bid reaches the same `RangeError` rather than a validation rejection.
- Fix: `Math.round` the per-acre bid, require a safe integer, bound it to the published rent band, and return `VALIDATION_ERROR` before any state write.

---

## Medium

### F52R-5 - Sale lots gate on the catalog reserve; the soil/cycle reserve is display-only

- Evidence chain: `land-auctions.ts:369-373` (`reserveCents = isRent ? ... : definition.reserve_price_cents ?? opening_bid_cents`); `:174-201` publishes `engineReserveCentsPerAcre` beside `reserveCentsPerAcre`; `lease-engine.ts#leaseAuctionReserveCentsPerAcre` (`:791-813`) is only read into data for sale lots. P1: CRP strip engine 4,723 c/ac vs gate 180,000 c/ac; Dad's 25,533 vs 790,000.
- Impact: "reserve from soil and commodity cycle" is false for sale lots; an agent cannot tell which published reserve gates the bid.
- Fix: name the gate reserve explicitly or gate on `max(catalogReserve, engineReserve)`; publish `gateReserveSource`.

### F52R-6 - `engineReserveCentsPerAcre` is not always the soil/cycle reserve

- Evidence chain: `land-auctions.ts:93-115` `engineReserveCentsPerAcre` falls back to `round(openingBidCents / acres)` when the parcel has no purchase price. P1: `auction_home_place_rent` -> 650 c/ac under the name `engineReserveCentsPerAcre`, while `leaseAuctionReserveCentsPerAcre` was never called for it.
- Impact: the readout's "engine reserve" is 43x below the gating catalog rent on that lot, with no label distinguishing them.
- Fix: rename the fallback or omit the field when the soil/cycle quote is unavailable.

### F52R-7 - Per-acre/total unit drift for sale lots between preview and clearing result

- Evidence chain: preview divides by acres (`land-auctions.ts:258-263`); the clearing helper's fields are named `...CentsPerAcre` (`lease-engine.ts:897-905`) but receive totals (`land-auctions.ts:429-435`) and are spread into the result unchanged (`:480`, `:569`, `:665`). P3: preview 198,944 vs result 6,963,037.
- Impact: the same field name differs by 35x (acres) between two agent-visible surfaces; `currentBidCents` on the persisted lot is a total with a unitless name.
- Fix: make `LeaseAuctionResult` unit-explicit (`unit`, `reserveCents`, `agentBidCents`) or convert to per-acre at the boundary.

### F52R-8 - Rent auction bypasses the published cash-rent band

- Evidence chain: `lease-engine.ts#clampLeaseRentPerAcreCents` (`:109-117`) bounds every negotiated lease to `LEASE_RENT_PER_ACRE_BAND_CENTS` (`:97-100` = Story County 24,500-33,000); the auction rent branch never calls it (`land-auctions.ts:494-572`). P2: direct lease 24,500 c/ac vs auction gate 8,922 c/ac for the same parcel/day.
- Impact: two live rent authorities disagree by 2.7x; the auction can create a lease below the calibrated cash-rent floor.
- Fix: clamp the rent reserve/bid with `clampLeaseRentPerAcreCents` (or publish why auctions are exempt).

### F52R-9 - `auction_home_place_rent` can never be entered

- Evidence chain: `scenario.ts#buildStartingState` (`:576-584`) puts `home_place_40` in `state.land.parcels` as the starting lease; `land-auctions.ts:352-358` rejects any parcel already in `state.land.parcels` with `ALREADY_HELD` (checked after the window check at `:326-341`, so at day 250 it is the returned code).
- Impact: one of six catalog lots is dead every season; the catalog implies an opportunity that cannot exist.
- Fix: remove the lot from the catalog or make it the buyout/lease-renewal path.

### F52R-10 - Rent renegotiation is self-approved by the agent, with two request writers on one seam

- Evidence chain: `land-auctions.ts#request_rent_renegotiation` (`:672-776`) records a request; `land-auctions.ts#decide_rent_renegotiation` (`:778-860`) calls `lease-engine.ts#decideRentRenegotiationForState` (`:1902-2018`), which accepts the agent's own requested rent (bounded to 0.9-1.1x cycle-adjusted fair, `:999-1072`). Separately `src/farmbench/tools/registry/community.ts#negotiate_lease` (`:1683-1767`) writes the same `landAuctions.renegotiations` array with a standing-discount proposal instead of the cycle quote.
- Impact: one agent both asks and grants a rent change, a real cost lever; the two request tools price the same request differently.
- Fix: require an engine-side landlord acceptance (seeded or standing-derived) rather than an agent decision, and retire one request writer.

---

## Low

### F52R-11 - `daysUntilClose` is 0 before the window opens and status conflates "upcoming" with "closed"

- Evidence chain: `land-auctions.ts:268-270` (`isOpen ? max(0, closesDay - day) : 0`); `catalogLotStatus` (`:83-91`) maps anything not open to `'closed'`. P1: all six lots show `AUCTION_NOT_OPEN` with `daysUntilClose: 0` and `status: closed`.
- Impact: an agent can read "closes today" when the auction has not opened.
- Fix: publish a signed `daysUntilClose` and a three-way status (`upcoming|open|closed`).

### F52R-12 - Neighbour bids are seed-independent

- Evidence chain: `lease-engine.ts#stableUnitInterval` (`:830-836`) hashes only the neighbour id; no `uniform`/`RNG_STREAMS` draw in `neighbourAuctionBids` (`:842-891`).
- Impact: the auction contributes no seed-driven variation; two seeds with the same state clear identically. Deterministic under seed 1 (a pass for the lens) but not part of the seed-generalization surface.
- Fix: mix `systemSeed` into the appetite hash if seed variation is intended; otherwise document the deliberate choice.

### F52R-13 - Sale auction records no purchase basis

- Evidence chain: `land-auctions.ts:601-613` posts the ledger and parcel but never calls `recordPurchaseBasis`, unlike `src/farmbench/tools/registry/leases.ts#buy_land` (`:921-925`). `parcel-transfers.ts#parcelCostBasisCents` (`:110-133`) then falls back to `marketValueCents`.
- Impact: when the winning bid exceeds the capped market value, tax basis understates what was paid.
- Fix: call `recordPurchaseBasis(state, landBasisKey(parcel.id), totalCents)` exactly as `buy_land` does.

### F52R-14 - The auction-created lease has no landlord identity

- Evidence chain: `land-auctions.ts:513-521` calls `createLeaseAgreement` without `landlordId`; every `create_lease` path passes one (`leases.ts:471-479`). `reputation.ts#landlordReputationKey` (`:161-178`) falls back to `COUNTERPARTY.landlord`.
- Impact: landlord standing for auction leases is not attributed to the named lessor.
- Fix: stamp `landlordId` from the parcel/named landlord.

### F52R-15 - Dead auction lifecycle states and notices

- Evidence chain: `land-auction-state.ts:22` declares `open|closed|won|lost|withdrawn` and `renewal` as a kind (`:11`); only `won` is written (`land-auctions.ts:545`, `:640`) and only `closed` is written by `financial-lifecycle.ts:328-342` (which requires `open`). `LAND_AUCTION_CLOSED` (`:333-341`) never fires; a loss writes nothing at all (`:457-484`).
- Impact: docs and types advertise states/events an agent can never observe; a lost bid leaves no evidence.
- Fix: persist a `lost` lot with the top neighbour bid, and emit win/loss notices.

### F52R-16 - Sale auctions are dominated by `buy_land` for the same parcel

- Evidence chain: `leases.ts#buy_land` (`:767-925`) buys any catalog parcel in the same phase at exactly `purchase_price x acres + closing`, with financing, while the auction requires beating the neighbour ladder (P3: ~10.5% above catalog) and is cash-only (`land-auctions.ts:575-588`).
- Impact: a rational agent never uses the sale auction; the auction premium is not signalled as a premium in the preview.
- Fix: give the auction a distinct edge (discount lots, off-catalog parcels, seller financing) or drop it in favour of `buy_land`.

---

## Passing checks (no finding)

- `get_land_auctions` and `bid_on_land_auction` are registered, ordered, phase-correct and dispatcher-reachable (P1).
- `settleLeaseAuction` has one live caller, the bid tool (`land-auctions.ts:429`); `neighbourAuctionBids` is called by both the preview (`:210`) and the clearing helper (`lease-engine.ts:922`).
- A below-reserve or outbid bid returns the input state unchanged with an explicit code (`land-auctions.ts:404-422`, `:457-484`).
- Caller price keys never reach settlement and are echoed (`land-auctions.ts:381-385`).
- A sale win posts a balanced ledger entry, a market-capped NAV parcel and a field (`:589-668`).
- The clearing is first-price: when the agent wins, the settled price equals its bid (no hidden flat price); the neighbour ladder decides `OUTBID` (P3).
