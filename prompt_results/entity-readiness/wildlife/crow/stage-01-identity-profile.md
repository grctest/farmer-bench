# Stage 1 — Identity and profile

**Verdict: partially functional — stale active-days window (WLD-crow-07)** (source-verified). `WILDLIFE_PROFILES.crow` (`wildlife.ts:52-57`) publishes peak 200, spread 100, damage 0.025, but vulnerable days 40–260 (prompt says 40–140). `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100,000` and the 0.18 cap (`:147`) are confirmed; the prompt's 0.4 cap is stale (WLD-crow-01). Caps 12/30/4 are module constants (WLD-crow-06). **Trace:** `WILDLIFE_PROFILES` → `wildlifeControlCatalogue` → status tools. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. Open finding(s) carried here: `WLD-crow-01`, `WLD-crow-06`, `WLD-crow-07`. No runtime provider or full suite was run.
