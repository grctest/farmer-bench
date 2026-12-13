# Stage 1 - Orientation

Question: does `buildObservation` surface land auctions, reserve guidance and neighbour bids before bidding?

## What works

- `buildObservation` publishes `auctions.landLots` for open lots (`src/farmbench/engine/observe-views.ts:1057-1090`), and `get_land_auctions` returns the full lot view: catalog + recorded lots with `soilClass`, parcel features, `engineReserveCentsPerAcre`, `reserveCentsPerAcre`, `topNeighbourId`, `topNeighbourBidCentsPerAcre`, `neighbourBidCount`, `windowCode`, `isOpen` and `daysUntilClose` (`src/farmbench/tools/registry/land-auctions.ts:128-300`).
- Reserve guidance is explicit and split: the engine soil/cycle quote and the actual gate are both reported.
- Renegotiation state is included in the same payload (`landAuctions.renegotiations`).

## What is broken or missing

- Neighbour bids are fully previewable before the agent bids (intended by the persona, but it removes any sealed-bid uncertainty - see FB-52-02).
- For sale lots the displayed `reserveCentsPerAcre` is the catalog reserve / acres while `engineReserveCentsPerAcre` is the soil/cycle quote; the two can disagree and only the catalog one gates (FB-52-01).

## Fix

See FB-52-01 and FB-52-02.
