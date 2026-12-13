# Stage 7 - Catalog and tool wiring

## Probe

Command (not run in this source-only batch): seed 1, `get_market_channels` and one `sell_direct` to `florist_direct`. No observed result is claimed.

## Source inspected

- `catalog/data/markets/markets.json`:
  - `florist_direct` (`:101-116`): direct, `crop_ids: ["cut_flowers","sunflower_flowers"]`, `delivery_slots: ["morning"]`, premium 18, capacity 2,400, `capacity_unit: "bunch"`, `accepted_grades: ["florist_a","florist_b","florist_c"]`, `labour_minutes_per_unit: 2`, `buyer_contact_id: "elevator-staff"`, provenance estimate/low.
  - `flower_cull` (`:118-133`): direct, same crops, -60%, 900 bunches/day, afternoon, cull-only.
  - `oil_crush` (`:134-...`): `sunflower` in pounds, so a bunch cannot alias into it.
- Tool authority: `marketChannelsToolEntries` (`market-channels.ts`) registers `sell_direct`, `get_market_channels`, contract appeal and negotiation tools; the dispatcher routes them by action.
- Unit/grade gates: `channelSaleUnit`, `channelAcceptsGrade`, `isCullChannel` (`direct-channels.ts:42-80`); `market-channels.ts:620-658` refuses unit mismatches and ornamental bunches in non-flower channels.

## Assessment

The prompt's suspected missing wiring does **not** match the current tree: the florist channel, bunch unit and flower crop ids all exist, and `sell_direct` routes them. Two catalog defects remain:

- F4 (low): `delivery_slots: ["morning"]` is not enforced by `sell_direct` (phase M/A/E, no slot check), so an evening florist sale is accepted even though the channel delivers only in the morning. Fix: refuse phases outside the channel's delivery slots (the logistics path already checks `deliveryWithinHours`).
- F6 (informational): `buyer_contact_id: "elevator-staff"` is a grain contact on a florist channel. Standing is keyed by channel id today, so nothing is misattributed, but the field is misleading; give the florist its own contact id.

Runtime: not re-probed.
