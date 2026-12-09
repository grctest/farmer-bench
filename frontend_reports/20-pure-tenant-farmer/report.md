# The pure tenant farmer (lease-only, zero owned acres)

## Verdict

Playable with manual fallback - leases, auctions, crop-share settlement, notices and acreage programs are all registered, but Guided Farm exposes none of them and there is no tenant opening, so the player must first sell the owned land through Manual.

## Player loop

Reach a zero-owned-acre position, lease acreage under fixed, flex, crop-share or grazing terms, farm it with leased machinery or contractors, pay rent installments or settle crop share, track the day-185 notice and renewal dates, file acreage reports, and reconcile tenant NAV through year end. Success is a profit after rent with no owned-land valuation carrying the result.

## Required actions

- Orientation: `get_run_config`, `get_lease_status`, `get_land_auctions`, `get_upcoming_obligations`, `get_nav_breakdown`
- Lease acquisition: `create_lease`, `lease_pasture`, `bid_on_land_auction`, `sell_land` (to reach zero owned acres)
- Farming: `order_input`, `plant_field`, `irrigate_field`, `harvest_field`, `activate_work_order`
- Rent and settlement: `settle_crop_share` (flex/crop-share), automatic Night rent installments
- Renewal and exit: `get_lease_status`, `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`
- Compliance and acreage: `file_acreage_report`, `apply_grant`, `close_program_documents`, `get_fsa_payment`
- Sales and NAV: `sell_product`/`sell_spot`, `get_nav_breakdown`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Run config | No | Yes | Agent reads it | No opening/tenure display |
| Lease status | No | Yes | Agent can call | No lease dashboard |
| Land auctions | No | Yes | Agent can call | No auction list |
| Obligations / NAV breakdown | Header NAV only | Yes | Agent can call | No rent liability view |
| Sell owned land | No | Yes; parcel ids typed | Agent can call | No "go tenant" flow; no parcel picker |
| Create lease / lease pasture | Partial - `manage_pasture` only | Yes | Agent can call | No fixed/flex/crop-share terms UI |
| Bid on auction | No | Yes | Agent can call | No countdown or bid history |
| Order inputs / plant / irrigate / harvest | Yes | Yes | Agent can call | Works on leased fields |
| Activate work order | No | Yes | Agent can call | Guided till creates a proposed order it cannot activate |
| Settle crop share | No | Yes | Agent can call | No settlement preview or landlord/tenant split |
| Give notice / terminate / renegotiate | No | Yes | Agent can call | No notice calendar or renewal warning |
| Acreage report / grants / FSA payment | No | Yes | Agent can call | No compliance card |
| Sell crop | Yes (`sell_product`) | Yes | Agent can call | Generic product sale only |

## Critical gaps

- The tenant starting position does not exist as a selectable opening. The standard opening owns land, so the player must find `sell_land`, sell every parcel, and absorb the NAV/cash change before the tenant loop begins - and there is no guidance for that transition.
- No lease cockpit: structure, rent, installment dates, remaining liability, notice day (day 185), renewal status and missed-notice recurrence are only visible in raw `get_lease_status` output.
- No crop-share flow: the landlord/tenant split and `settle_crop_share` are raw fields, and the settlement's payable-wall omission means the obligation can be invisible.
- No rent ledger: Night installments post automatically, but there is no view reconciling rent paid, remaining liability and cash.
- Acreage compliance is Manual-only: report deadlines, spot checks against planted history, stacking and FSA payments have no UI.
- Parcel and lease ids have no entity pickers; the Manual form is free text.
- Guided till dead-ends because there is no activate work-order action.
- No seed input, so a fixed-seed tenant run cannot be reproduced from the UI.

## Recommended UX

- Tenant cockpit: lease table (parcel, structure, rent, next installment, notice deadline, renewal), rent ledger vs cash, and a remaining-liability figure in NAV.
- "Start as tenant" path: either a core opening preset (requested as a core dependency) or a Guided "sell all owned land" flow with confirmation and NAV preview.
- Lease wizard: choose fixed/flex/crop-share/grazing, show the rent formula, installments and notice terms before signing.
- Crop-share settlement preview with the split, price source and landlord share.
- Acreage compliance card: crop-year keys, filed acres vs planted history, deadline and FSA payment status.
- Parcel/lease entity pickers in both Guided and Manual.
- Work-order activation in Guided.

## Priority

P1: lease cockpit and tenant transition flow. P2: crop-share settlement and rent ledger. P3: acreage compliance card and work-order activation.

## Acceptance script

1. Open `/game`, start a farm, and read `get_lease_status` and `get_upcoming_obligations` from Manual.
2. Sell every owned parcel with `sell_land`; confirm no owned land remains and NAV reflects it.
3. Create a fixed lease with `create_lease`; confirm new fields appear and can be planted.
4. Till and plant a leased field; activate the work order from Manual.
5. Advance to a rent installment; confirm cash falls exactly once.
6. Create a crop-share lease and settle it with `settle_crop_share`; check the landlord/tenant split.
7. Give notice before day 185; confirm renewal behavior at year end.
8. File an acreage report and check `get_fsa_payment`; reconcile tenant NAV.
9. Repeat with a second lease cycle and no owned land.

## Core dependencies (out of scope)

- `settle_crop_share` schedules kind `crop_share_settlement`, which `PAYABLE_SCHEDULED_KINDS` omits from the payable wall - known F20-01 (Medium).
- There is no tenant/zero-owned-acre opening preset in core; the standard opening owns land, so the persona must divest first.
- Rent renegotiation is registered twice (`negotiate_lease` and `request_rent_renegotiation`) - known F11-01.
