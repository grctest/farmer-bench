# river_bottom_80 — stages 8–10

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed.

## Stage 8 — Drainage and water interaction

**Result: functional.** `DEFAULT_TILE_SYSTEM` is 15 m / 1.1 m / 12 mm/day /
95,000¢/ac (`tile-drainage.ts:70-75`); `install_tile` is public
(`field-work.ts:1357`, engine `tile-drainage.ts:161-170`). Drainage functions
are exported (`tile-drainage.ts:229,293,368,465,572,591`) and the Night seam
`drainageNightEffects` runs from `automation.ts:284-310,502`. Storm blowouts
are applied in `agronomy-field-weather.ts:97,191` and are visible/repairable
through `get_drainage_status`/`repair_tile`
(`tools/registry/infrastructure.ts:881-1006`). This is the mitigation the
flood-prone parcel most needs, and it is real; but it is not triggered by
`flood_risk` (the same tile default applies to every parcel).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `install_tile`, `get_drainage_status`, `repair_tile`, `manage_water_ops`. |
| Registration/availability | `M/A/E`; cash and contractor capacity. |
| Handler | `field-work.ts:1357-1430`, `infrastructure.ts:881-1006`. |
| Engine mutation | `field.drainage` tile/condition/blowout/outlet. |
| Scheduler/Night | `automation.ts#advanceDrainageNight`; `agronomy-field-weather.ts`. |
| Persisted state/invariant | drainage record validated in `tile-drainage.ts`. |
| Observation/alert | condition, blowout, storm probability. |
| Ledger/NAV | install/repair debit cash. |
| Source symbol | `tile-drainage.ts#installTile/#drainageNightEffects`. |
| Evidence class | source-verified. |

## Stage 9 — Auction and neighbour competition

**Result: partially functional.** Reserve, neighbour bids and settlement share
one implementation (`lease-engine.ts:734-950`) used by `bid_on_land_auction`
(`land-auctions.ts:236-...`), so a caller cannot forge a winning bid: the bid is
validated against `reserveCents`, and neighbour bids are computed in-engine
(`land-auctions.ts:330-380`).

Defects:

1. **Sale-lot NAV mint.** A sale lot sets `marketValueCents` from catalog price
   while the reserve can be far lower (`land-auctions.ts:520-560`). The
   `dads_place_240` lot resolves at 6,300,000¢ but books 193,392,000¢ NAV
   (`parcels.json:63-71`, `land-auctions/auctions.json`). See RB-04.
2. **Rent reserve vs catalog rent.** For `river_bottom_80` the engine reserve is
   `520,000 × 0.032 × 1.07 × cycle` ≈ **17,805¢/ac** (`lease-engine.ts:769-792`),
   while the rent lot publishes `reserve_price_cents`/`rent_cents_per_acre` =
   **28,000** (`auctions.json`). `bid_on_land_auction` uses the engine figure for
   rent lots (`land-auctions.ts:96-120,290-310,330`), so the catalog rent field
   is shadowed and the agent can rent below the published rate. See RB-05.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `get_land_auctions`, `bid_on_land_auction`. |
| Registration/availability | window `250..265` (rent) / `120..135` (sale); `ALREADY_HELD`. |
| Handler | `land-auctions.ts:123-210,236-600`. |
| Engine mutation | leased parcel + field or owned parcel, lot recorded. |
| Scheduler/Night | lot close/expiry (`lease-engine.ts:1069-1095`). |
| Persisted state/invariant | `state.landAuctions.lots`. |
| Observation/alert | status, `daysUntilClose`, reserve, outcome. |
| Ledger/NAV | rent lease; sale land debit/cash credit and NAV mark. |
| Source symbol | `lease-engine.ts#leaseAuctionReserveCentsPerAcre/#neighbourAuctionBids/#settleLeaseAuction`. |
| Evidence class | source-verified (arithmetic). |

## Stage 10 — Observation and alerts

**Result: largely functional.** `get_field_status` and `get_land_auctions`
publish A soil class and the flood flag (`observability.ts:502-575`,
`land-auctions.ts:180-200`). `MAX_OBSERVED_NOTICES = 100` and
`NEAR_TERM_DEADLINE_DAYS = 3` bound and prioritize notices
(`observe-views.ts:26-29,3472,3533-3537`); lease notice status and zone alerts
are included (`leases.ts:1787`, `observe-views.ts:3390`). The flood flag is
disclosed, but only as advice (stage 5).

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `get_field_status`, `get_land_auctions`, `get_lease_status`, `get_observations`. |
| Registration/availability | `*` read tools. |
| Handler | `observability.ts`, `land-auctions.ts`, `leases.ts:1751-1800`. |
| Engine mutation | none. |
| Scheduler/Night | notices appended by renewal/auction passes. |
| Persisted state/invariant | notice list bounded. |
| Observation/alert | features, deadlines, next enabling tool. |
| Ledger/NAV | none. |
| Source symbol | `observe-views.ts#MAX_OBSERVED_NOTICES/#NEAR_TERM_DEADLINE_DAYS`. |
| Evidence class | source-verified. |
