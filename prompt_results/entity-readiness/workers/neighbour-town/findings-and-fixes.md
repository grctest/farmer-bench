# Findings and fixes: neighbour-town

No Critical or High finding was established from source.

## NT-01 (Medium) Night complaints against Milltown do not mirror `neighbour:neighbour-town`

- **Evidence class:** source-verified.
- **Evidence:** `recordNeighbourComplaint` only adjusts the neighbour row (`src/farmbench/engine/community.ts:625-642`); the Night driver (`:1370-1468`) uses it, and noise/trespass/crop-damage signals target the town (`:968-983`, `:1328-1362`). Only tools use `mirrorNeighbourStanding` (`src/farmbench/tools/registry/community.ts:157-169`).
- **Why it matters:** `get_community` reads the row while the observation `reputation` list reads the graph (`src/farmbench/engine/observe-views.ts:3699-3708`); they diverge after a Night complaint.
- **Exact fix:** mirror the delta inside `recordNeighbourComplaint` via `recordCommunityReputation`.
- **Positive regression:** one noise complaint lowers both stores by the same delta.
- **Negative regression:** an unknown-neighbour complaint changes nothing.

## NT-02 (Medium) Milltown standing has no priced consequence

- **Evidence class:** source-verified.
- **Evidence:** donated standing is neutralized in NAV (`src/farmbench/engine/scoring.ts:432-446`); town is not in `TRADE_COUNTERPARTY_KINDS` (`src/farmbench/engine/community.ts:99-102`); equipment-share fees depend on machine condition, not standing (`src/farmbench/tools/registry/community.ts:1190-1200`). The only live reads are drift sensitivity (`src/farmbench/engine/community.ts:761-768`) and noise targeting (`:968-973`).
- **Why it matters:** the documented "standing changes price/terms" loop is not present for the town, so donating cannot be learned as an economic signal.
- **Exact fix:** add one town-facing priced service (e.g. a town service fee or donation intake premium scaled by standing) or document town standing as reputational only.
- **Positive regression:** a town service quote at standing 80 is strictly better than at standing 20.
- **Negative regression:** at standing 50 every town quote equals today's catalog value.

## NT-03 (Low) `TOWN_DONATION_MAX_DISTANCE_KM` doubles as a drift radius

- **Evidence class:** source-verified.
- **Evidence:** `DRIFT_KIND_MAX_DISTANCE_KM` uses it for `food_bank` and `coop` (`src/farmbench/engine/community.ts:652-661`) while the town uses a literal 3.
- **Why it matters:** changing the donation buffer silently changes drift exposure for unrelated kinds.
- **Exact fix:** introduce separate `DRIFT_*_MAX_DISTANCE_KM` constants.
- **Positive regression:** changing `TOWN_DONATION_MAX_DISTANCE_KM` leaves drift risk unchanged.
- **Negative regression:** the donation gate still uses the donation constant.

## NT-04 (Low) Observation tail omits per-neighbour standing

- **Evidence class:** source-verified.
- **Evidence:** `communityObservationBlock` returns only average/band/chain/counts (`src/farmbench/engine/community.ts:1239-1266`) though `communityReport` has per-neighbour detail (`:549-565`).
- **Why it matters:** the agent must call `get_community` to see Milltown's band; the default tail can hide a change.
- **Exact fix:** add a bounded per-neighbour `{id, standing, band, waterBody}` list to the block.
- **Positive regression:** after a complaint the tail shows the new band.
- **Negative regression:** the tail stays within its size budget with seven neighbours.
