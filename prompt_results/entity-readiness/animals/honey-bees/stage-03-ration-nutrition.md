# Stage 3 — Ration and nutrition (good and bad)

**Verdict: Partially functional.**

Evidence class: `source-verified` only.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=feed` (syrup lot + `quantityKg`), `manage_bees action=water`, `get_apiary_quality` publishes `beeFeedTicksRemaining`, `winterRisk`, `forageDearthTicks` | `registry-livestock-bees-actions.ts`, `registry/foundation.ts` | source-verified |
| Reachable | Feed requires a live colony, a `sugar-syrup` inventory lot (catalog category `bee_supply`, unit `kg`), positive integer kg ≤ lot quantity | `manageBeesFeed` | source-verified |
| Executed | Feed deducts the lot, adds `syrupReserveKg` and `syrupReserveValueCents`, raises `valueCents`, resets `forageDearthTicks`, posts inventory→apiary ledger | `manageBeesFeed` | source-verified |
| Executed | Tick consumes winter ration: daily ration formula `(calibratedRationKg / winterPhaseCount) * 4`; honey first then syrup; deficit accumulated into `winterFeedDeficitKg`; `settleApiaryWinterAndStorage` applies shortfall fraction to health/population at day 365 night and nectar-season start night | `engine/bees.ts#createApiarySystem`, `engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` | source-verified |
| Executed | Nectar flow 0.08 kg/day in nectar season days 60–240, gated by queenright, not rented, `placementFactor`, bloom multiplier, `sitingHazard`, water factor and forage weather | `engine/bees.ts#createApiarySystem` | source-verified |
| Executed | Flower-strip cut: `bloomBonusForField` returns dearth floor 0.3 for 45 days (`FORAGE_CUT_NECTAR_WINDOW_DAYS`) after `lastForageCutDay`, applied through `bloomMultiplier` into nectar flow; dearth ticks persist and after 28 ticks apply `FORAGE_DEARTH_HEALTH_PER_TICK` (0.25) scaling with `(1 - bloomMultiplier)` plus 0.1% population loss per tick | `apiary-quality.ts#bloomBonusForField`, `apiary-gates.ts#FORAGE_DEARTH_*` | source-verified |
| Effective | `deriveWinterRisk` returns `medium` when the deficit/dearth/mite/survivor score is 1 and `high` at ≥2, reading persisted `syrupReserveKg`, `honeyKg`, `winterFeedDeficitKg`, `forageDearthTicks`, `miteLevel`, `springSurvivors` | `engine/bees.ts#deriveWinterRisk` | source-verified |
| Observable | `apiaryAlerts` flags `feedEtaTicks < 56`, dearth past grace, water stress; `get_apiary_quality` returns `winterRisk` and `beeFeedTicksRemaining` | `engine/bees.ts#apiaryAlerts` | source-verified |
| Settled | Winter feed expense posts once (feed debit / apiary credit) for consumed syrup; feed movement is inventory→apiary (no cash double-count) | `createApiarySystem` | source-verified |
| Durable | `syrupReserveKg`, `syrupReserveValueCents`, `winterFeedDeficitKg`, `starvationTicks`, `forageDearthTicks` are persisted apiary fields with invariant checks | `invariants-livestock.ts` | source-verified |

## Trace

- No-seam colony: bloom from `apiaryBloomActive(day)` calendar (wildflower gap 0.55 inside nectar season when inactive).
- Seam colony: bloom from its field stand (`bloomBonusForField`), with cut override.
- Starvation path: cut planted bloom → `bloomMultiplier` 0.3 → `forageDearthTicks` climbs → after 28 ticks health debits → winter reserve drains → `winterFeedDeficitKg` > 0 → health/population shortfall at the year-end assessment. This is a real, persisted mortality path, not a notice.

## Findings

- **F-03 (Medium):** catalog `winter_feed_target_kg` is 15 kg, but the authority is `winterFeedRationKg` → `calibratedWinterRationKg()` = 60 lb ≈ **27.22 kg**. The catalog value is ignored (the code comments say so). An agent that feeds to the advertised 15 kg target will still carry ~12.2 kg of deficit and take the year-end health/population hit. The observation's `beeFeedTicksRemaining`/`winterRationKg` are computed from the 27.22 kg authority, but the catalog number stays misleading.
- Water stress is real and persisted; `manage_bees action=water` is once-keyed per day and priced (2¢/L).
