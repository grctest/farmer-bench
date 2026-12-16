# Stage 7 — Damage settlement

Question: does a burned or spray-damaged cell reduce `qDayRollup` quality, yield or NAV in the same seeded run?

## What works

- **source-verified** per-cell `damage01` reduces `physicalQuality = (1 - 0.5*hail) * (1 - damage01)` and `nutrientQuality` carries the burn factors (`grid-tick.ts:1092-1100`), both accumulated into the cell's running-day quality.
- **source-verified** `closeDayCell` closes those channels into `qDay` (kernels.ts:259-287), and `qDayRollup` aggregates them per zone weighted by acres (`grid-tick.ts:1421`), feeding `gridQualityFactorFor` and therefore the field quality factor used by scoring.
- **source-verified** the scalar path multiplies `nutrientQuality` by the same burn factors (`crop-nutrients.ts:296-308`), so yield and quality see the burn on unzoned fields too.
- **source-verified** NAV uses the scored state (`computeNav`), and grid quality reaches it through the quality factor.

## Gaps

- No agent-facing readout shows the burn receipt or per-cell qDay that would let an agent connect a burn to the quality factor (stage 1), so settlement is observable only indirectly through field quality.

## Fix

- Surface the burn receipt (worst factor, burned cells, floor cells) and per-zone qDay means in `get_zone_detail`/`get_field_status`.
