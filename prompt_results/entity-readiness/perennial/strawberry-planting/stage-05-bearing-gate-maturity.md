# Stage 5: Multi-year maturation and the bearing gate — `strawberry`

Verdict: **Partially functional (provisional economics)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| one-year gate permits in-year harvest | `perennial-blocks.ts#harvestBlock:476-477` | source-verified | PASS |
| provisional tag on lot and status | `perennial-blocks.ts:514-527`, `:637-642`; `tools/registry/perennial-blocks.ts:499-501` | source-verified | PASS |
| no calibrated haircut | `perennial-blocks.ts:493-512` | source-verified | WARN — ST-01 |

**Trace/analysis:** age 1 satisfies `bearingAgeYears = 1`, so a year-0 block can sell fruit within the scored horizon. `FAST_BEARING_PERENNIAL_PROVISIONAL` (`:129-136`) marks the band unverified and the tag survives harvest/sale/status (**source-verified**, ST-F3), but `valueCents` uses the full provisional band with no discount (**ST-01, High**). Register constant tracked at `catalog/source-register.ts:1346,1529` (**committed-artifact**).
