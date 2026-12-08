# hill_quarter_160 — stages 8–10

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed.

## Stage 8 — Drainage and water interaction

**Result: functional.** `DEFAULT_TILE_SYSTEM` is 15 m / 1.1 m / 12 mm/day /
95,000¢/ac (`tile-drainage.ts:70-75`); `install_tile` is public
(`field-work.ts:1357`, engine `tile-drainage.ts:161-170`). The drainage
functions are exported (`tile-drainage.ts:229,293,368,465,572,591`) and Night
runs `drainageNightEffects` (`automation.ts:284-310,502`); storm blowouts are
applied in `agronomy-field-weather.ts:97,191` and can be inspected/repaired
(`tools/registry/infrastructure.ts:881-1006`). On heavy `clay_loam` C ground
drainage is the main mitigation for the trafficability ceiling, and it is wired
to the persisted water state.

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

**Result: partially functional.** `leaseAuctionReserveCentsPerAcre`,
`neighbourAuctionBids` and `settleLeaseAuction` are one shared implementation
(`lease-engine.ts:734-950`) used by `bid_on_land_auction`
(`land-auctions.ts:236-...`); the C multiplier 0.82 lowers the reserve
(`lease-engine.ts:717-724`). The bid is validated against the reserve and
neighbour bids are engine-computed, so a caller cannot forge a winning bid
(`land-auctions.ts:330-380`).

Defects:

1. **Sale-lot NAV mint.** A sale lot books `marketValueCents` from catalog
   price while its reserve can be far lower (`land-auctions.ts:520-560`):
   `dads_place_240` at 6,300,000¢ reserve books 193,392,000¢ NAV
   (`parcels.json:63-71`, `auctions.json`). See HQ-04.
2. **Rent reserve vs catalog rent.** Engine reserve for `hill_quarter_160` is
   `340,000 × 0.032 × 0.82 × cycle` ≈ **8,922¢/ac** (`lease-engine.ts:769-792`),
   versus the catalog `reserve_price_cents`/`rent_cents_per_acre` = **28,000**
   (`auctions.json`). The rent bid path uses the engine figure
   (`land-auctions.ts:96-120,290-310`), shadowing the catalog. See HQ-05.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `get_land_auctions`, `bid_on_land_auction`. |
| Registration/availability | rent window `250..265`; sale `120..135`; `ALREADY_HELD`. |
| Handler | `land-auctions.ts:123-210,236-600`. |
| Engine mutation | leased parcel + field, or owned parcel; lot recorded. |
| Scheduler/Night | lot close/expiry (`lease-engine.ts:1069-1095`). |
| Persisted state/invariant | `state.landAuctions.lots`. |
| Observation/alert | status, `daysUntilClose`, reserve, outcome. |
| Ledger/NAV | rent lease; sale land debit/cash credit and NAV mark. |
| Source symbol | `lease-engine.ts#leaseAuctionReserveCentsPerAcre/#settleLeaseAuction`. |
| Evidence class | source-verified (arithmetic). |

## Stage 10 — Observation and alerts

**Result: largely functional.** `get_field_status` and `get_land_auctions`
publish the C soil class (`observability.ts:502-575`,
`land-auctions.ts:180-200`). `MAX_OBSERVED_NOTICES = 100` and
`NEAR_TERM_DEADLINE_DAYS = 3` bound/prioritize notices
(`observe-views.ts:26-29,3472,3533-3537`); lease notice status and zone alerts
are included (`leases.ts:1787`, `observe-views.ts:3390`). Erosion exposure is
not published as its own alert field, but the slope-driven runoff/erosion
figures are observable through soil and field status. A missed notice has a
narrow consequence (forced renewal, `LEASE_RENEWAL` notice, recurrence day;
HQ-03 re-graded Low), so the notice alert is accurate but the deadline only
costs the exit option, not rent.

| Gate | Evidence |
| --- | --- |
| Public tool/schema | `get_field_status`, `get_land_auctions`, `get_lease_status`, `get_observations`. |
| Registration/availability | `*` read tools. |
| Handler | `observability.ts`, `land-auctions.ts`, `leases.ts:1751-1800`. |
| Engine mutation | none. |
| Scheduler/Night | notices appended by renewal/auction passes. |
| Persisted state/invariant | notice list bounded. |
| Observation/alert | soil class, deadlines, next enabling tool. |
| Ledger/NAV | none. |
| Source symbol | `observe-views.ts#MAX_OBSERVED_NOTICES/#NEAR_TERM_DEADLINE_DAYS`. |
| Evidence class | source-verified. |
