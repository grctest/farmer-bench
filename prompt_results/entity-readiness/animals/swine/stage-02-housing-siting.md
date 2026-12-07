# Stage 2 - Housing and siting: best and worst

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Housing cap | `HERD_HOUSING_CAPS.swine = 100`, live in tick/welfare/purchase | source-verified |
| Facility assignment | `buyLivestock` rejects an unknown facility (`UNKNOWN_ID`) and one over design capacity (`HOUSING_CAP_EXCEEDED`) | source-verified |
| Facility capacities | 1,000 / 2,400 / 3,500 head vs the 100-head species cap | source-verified |
| Welfare | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` reads persisted housing/density/bedding | source-verified |
| Ventilation/water | density and water levers feed `heatIntakeFactor`/sufficiency in the tick | source-verified |

## Findings

### SW-F04 - Facility capacity differences never bind (Medium)

The three swine facilities advertise 1,000, 2,400 and 3,500 head, but the species cap is 100, so a 100-head pen fits the smallest facility 10x over. Capacity therefore cannot distinguish the facilities; only their cost (or a compliance classification, if any) can. An agent comparing "nursery vs finisher" capacity is misled.

- Fix: either lower the swine facility design capacities to a realistic band around the species cap, or let the species cap scale with the chosen facility (a larger facility admits more head), so the facility choice is consequential.
- Positive regression: a 100-head pen in the small finisher shows headroom; the same pen in the nursery respects nursery capacity.
- Negative regression: an over-capacity purchase still returns `HOUSING_CAP_EXCEEDED`.
