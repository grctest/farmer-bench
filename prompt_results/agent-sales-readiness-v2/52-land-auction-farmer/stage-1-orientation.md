# Stage 1 - Orientation

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/land-auctions.ts#get_land_auctions` (120-293), `src/farmbench/engine/observe-views.ts` land slice (1485-1537), `src/farmbench/engine/observe-alerts.ts` (1080).

## What works

Before bidding, an agent can read from `get_land_auctions` (phase `*`):

- every catalog lot merged with recorded outcomes: kind, acres, opening bid, reserve, rent, open/close days, `status`, `windowCode`, `isOpen`, `daysUntilClose`;
- `engineReserveCentsPerAcre` from the parcel's purchase price, soil class and the live commodity cycle;
- `reserveCentsPerAcre`, `topNeighbourId`/`topNeighbourBidCentsPerAcre` and `neighbourBidCount`;
- parcel features (flood risk, program eligibility) and rent-renegotiation requests.

The sales observation slice also lists open land lots with `enablingTool: 'bid_on_land_auction'` (`observe-views.ts:1485-1537`), and deadlines name the tool (`observe-alerts.ts:1080`).

## What is broken

For sale lots the displayed `reserveCentsPerAcre` is the catalog reserve divided by acres, while `engineReserveCentsPerAcre` is the soil/cycle quote; the tool does not say which one gates the bid. The bid tool gates on the catalog figure for sale lots (stage 3).

## Fix

Label the gating reserve explicitly (`gateReserveCentsPerAcre`) and mark the other as advisory.
