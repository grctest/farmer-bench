# Stage 1 — Soil N pool orientation

The agent must see mineral N and saturation state before deciding applications.

**Design intent:** `lat.md/crops.md#Soil` documents mineral N pools and mineralization; `lat.md/nutrient-herd-detail.md#Timing and retention` documents wet-spring retention; `lat.md/tool-domains.md#Schema fallbacks` requires enabling tools.

**What works (source-verified):** `createSoil` (`soil.ts:189-215`) seeds nitrate, ammonium and active-organic N; field observation now publishes `soilNitrateKgHa`, `soilAmmoniumKgHa` and `activeOrganicNKgHa` (`observe-views.ts:1693-1697`) plus `waterFilledPoreSpace` (`:1787-1788`). `get_nitrogen_balance` (`tools/registry/observability.ts:2407-2443`) returns nitrate, WFPS, denitrification and the `anaerobicGateOpen` flag with an enabling tool.

**What is broken (source-verified, Medium):** `get_nitrogen_balance` publishes only a current-day snapshot and omits the leaching flux and the ammonium/organic pools it may need to reconcile (F-3). **Verdict:** orientation is largely live; the read is partial.
