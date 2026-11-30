# Stage 6 — Observation and alerts (`seed-* / variety ids`)

The public population guide and stand read tools disclose bands, planted/final counts and variety choices, but the stand itself persists only a population factor.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Population guide | `get_seed_population_guide` (registry/w3-read-tools.ts:350-392) | source-verified | present |
| Stand read | `populationFactor`, `targetPlantsPerAcre` (w3-read-tools.ts:89-97) | source-verified | present |
| Variety read | `rankVarietiesCanonical` public ranking | source-verified | present |
| Persisted planted/final count | not on `CropStand` | source-verified | gap (F-02) |

## Complete trace

- **Public tool/action:** `get_seed_population_guide`, stand read.
- **Registration/availability:** single registry entries; read-only, phase `*`.
- **Handler:** reads catalog bands and stand fields.
- **Engine mutation:** none.
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** only `populationFactor` + canola `targetPlantsPerAcre` persisted.
- **Observation/alert:** out-of-band warning returned at planting and guide discloses acceptance.
- **Ledger/NAV:** none.

## Related findings

F-02, F-04 (uncovered crops cannot be ranked).

## Resolved / now-fixed

Population read tool confirmed live.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-zones.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-02`, `F-04`. No runtime provider or full suite was run.
