# Stage 1 — Orientation

The agent must see each field's erosion and runoff exposure before choosing cover.

**Design intent:** `lat.md/crops.md#Soil` documents cover, slope and erosion runoff; `lat.md/land-water.md#Drainage` documents waterways and sediment; `lat.md/tool-domains.md#Schema fallbacks` requires enabling tools.

**What works (source-verified):** `buildObservation` field rows now compute runoff with class-derived slope (C=6%, B=3%, else 1%) and cover `(cropStand ? 0.6 : 0.1) + min(0.2, residue/20000)` (`observe-views.ts:1835-1849`), matching settlement (`agronomy-field-weather.ts:249-251`). `get_field_status` (`tools/registry/observability.ts:441`) and `get_erosion_status` (`:2287`) are exposed with enabling tools; `soilTrafficabilityReason` (`soil.ts:462`) explains blocked fields.

**What is broken (source-verified, High):** `get_erosion_status` itself still calls `phosphorusPotassiumRunoffKgHa` with `slopePct: 0` and `coverPct: (residue ?? 0) > 0 ? 60 : 0` (`observability.ts:2304-2310`), so the dedicated read disagrees with `buildObservation` and with settlement. **Fix:** share a `runoffForField(state, field, weather, view)` seam between `settleFieldWeatherAndSoil` and both read paths.

**Verdict:** observation view repaired; dedicated erosion tool still a proxy.
