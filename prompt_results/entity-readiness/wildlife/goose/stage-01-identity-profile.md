# Stage 1 — Identity and profile

**Verdict: partially functional — stale active-days window (WLD-goose-07)** (source-verified). `WILDLIFE_PROFILES.goose` (`wildlife.ts:42-47`) publishes peak 120, spread 90, damage 0.03, but vulnerable days 0–150 (prompt says 0–45). `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100,000` and the 0.18 damage cap (`:147`) are confirmed; the prompt's 0.4 cap is stale (WLD-goose-01). Caps 12/30/4 are module constants (WLD-goose-06). **Trace:** `WILDLIFE_PROFILES` → `wildlifeControlCatalogue` → status tools. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events-breadth.ts`, `events.ts`. Open finding(s) carried here: `WLD-goose-01`, `WLD-goose-06`, `WLD-goose-07`. No runtime provider or full suite was run.
