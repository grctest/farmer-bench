# Stage 3 — Ration and nutrition

**Verdict: mostly functional (source-verified); B-F3.** Phase rations, 7-day switch penalty and heat intake are consumed at the tick; the only gap is planning-doc boundary drift.

| Claim | Evidence | Source |
|---|---|---|
| `SPECIES_RATIONS.broiler` required phases | source-verified | `livestock-ration.ts:63-67` |
| `BROILER_PHASES` 21/42 authoritative | source-verified | `livestock-ration.ts:112-127` (`:104-110` marks 0–14/28/63 stale) |
| Switch penalty 7 days | source-verified | `livestock-ration.ts:374,380`, `livestock-husbandry.ts:372` |
| Heat/water intake | source-verified | `livestock-ration.ts:783-842`, `livestock-tick.ts:236` |

Wrong-phase feed scores incomplete and triggers the switch penalty. No runtime probe.
