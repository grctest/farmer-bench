# Stage 4 — Rumour reliability

**Question:** does `RUMOUR_RELIABILITY` apply published bands, and does
`seededBriefingRumours` actually emit them on a live path?

## What the source shows

- `src/farmbench/engine/info-network.ts#RUMOUR_RELIABILITY` maps seven tags to
  bands: price 0.45, local_yield 0.6, elevator_queue 0.7,
  contractor_availability 0.65, land_equipment_sale 0.75, programme_deadline
  0.5, weather_claim 0.35. `#rumourReliability(tag)` throws on an unknown tag.
- `#seededBriefingRumours` is called from the live observation path:
  `src/farmbench/tools/registry/observe.ts` (line 351) builds the briefing
  rumours, and a public projection helper (line ~767) copies only published
  fields.
- Each `RumourItem` carries `reliability` and `evidenceStrength` beside
  `confidence`; a price rumour's claimed direction is grounded in the last two
  recorded closes at or before `claimDay`, and generation never mutates the farm.
- `#clampRumourDraw`/`rumourTruthRate` is explicitly "a reproducibility key, not
  a measured truth rate".

## Verdict

**Works.** Bands are published and the seeded briefing is live in observation.
Rumours are informational only (no settlement path), which is intended but is a
finding under the strict advisory rule (F2).

## Evidence

Source-verified: `engine/info-network.ts#RUMOUR_RELIABILITY`,
`#seededBriefingRumours`, `#clampRumourDraw`;
`tools/registry/observe.ts`.
