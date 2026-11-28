# Stage 4 — Diversified vs concentrated exposure

Spreading fields must change correlated flood and dry risk at settlement.

**Design intent:** `lat.md/spatial-realism.md#Field zones` and `lat.md/weather.md#Field weather` imply diversification changes joint exposure; `lat.md/precision-agronomy.md` covers zone management.

**What works (source-verified):** field positions are stable and each field's precipitation is resolved from its own location (`weather.ts:748,798`); `fieldWeather` returns per-field rain, frost, hail and drift inputs that feed crop outcomes. Two nearby fields therefore share a storm centroid while distant fields diverge, at least on the standard path.

**What is broken (source-verified, Medium):** there is no agent tool to change field footprint or to compare pairwise correlation before exposure is locked. Observability publishes positions but not correlation or cell factors (Stage 1, F-3), so the diversification decision cannot be priced from the read surface. **Fix:** add a `get_field_weather` read returning cell centroid, distance, correlation and precip factor, and a footprint-comparison view.

**Verdict:** correlation is physically real; the diversification decision is not tool-supported.
