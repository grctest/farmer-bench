# Stage 1 - Orientation

## What works (source-verified)

- `manage_bees action=offers` lists generated pollination offers with field, crop, window, fee per hive, required hives and settlement risk; `inspect_contracts`/status lists accepted contracts; `get_field_status` gives the stand's stage and GDD.
- The apiary quality read shows colonies and their status, and the contract tool returns the booking deposit.
- The bloom calendar and flower stage are readable.

## Gaps for an agent

- The overlay of "my stand's projected bloom window" against "offer window" is not a single row: the agent must compare `startDay/endDay` with the stand's stage/GDD itself (Medium).
- Settlement risk is a label with no probability or band (Low).

## Verdict

**Exposed and functional**.
