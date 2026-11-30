# Stage 1 — Identity and profile

**Verdict: fully functional** (source-verified). `WILDLIFE_PROFILES.deer` (`wildlife.ts:27-36`) publishes peak 210, spread 150, vulnerable 0–365 and damage 0.045/animal-day — all match the prompt. `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100,000` (`:150`) matches too. Caps (12/30/4) are module constants, not state-derived (WLD-deer-06). Gates Exposed–Repeatable PASS for profile identity. **Trace:** `WILDLIFE_PROFILES` → `wildlifeControlCatalogue` → status/scout tools. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. Open finding(s) carried here: `WLD-deer-06`. No runtime provider or full suite was run.
