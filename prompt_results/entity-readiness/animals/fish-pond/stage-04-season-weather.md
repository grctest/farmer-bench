# Stage 4 — Water quality, weather and the season chain

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `AQUACULTURE_SEASON_CHAIN`, `POND_SEASON_START_DAY`/`END_DAY` bound season | `animal-enterprises.ts:13-15`, `:317-321` | source-verified |
| Season chain read by night tick and availability predicate | `animal-enterprises.ts:340-347/:481-489` | source-verified |
| Weather/water change daily mortality and growth | `animal-enterprises.ts:491-529` | source-verified |
| 120-day growth fits season boundaries in 365-day horizon | `animal-enterprises.ts:48`, `:317-321` (source arithmetic) | source-verified |

## Full trace

- **Public tool/schema:** pond tools gated by `isPondSeasonActive` (`:340`); season chain read in `buildObservation`.
- **Registration/availability:** actions outside season refused/degraded (`buildPondStatus` `:317-321`).
- **Handler:** `advanceAquacultureNight` posts `POND_SEASON` notice at open/close (`:481-489`).
- **Engine mutation:** drought + hot/dry weather → shortage, health, mortality (`:491-529`).
- **Scheduler/Night:** nightly via `runTick`.
- **Persisted state/invariants:** season/health/survival; `state/invariants.ts:104`.
- **Observation/alert:** season boundaries and water forecast disclosed.
- **Ledger/NAV:** pond capital persists across season; no cash post at boundary.
- **Exact symbols:** `AQUACULTURE_SEASON_CHAIN` `animal-enterprises.ts:13`; `POND_SEASON_START_DAY` `:14`; `POND_SEASON_END_DAY` `:15`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Season gates stocking/feed/harvest (pass). Weather/water change mortality/growth (pass). 120 d fits 60–330 season (source arithmetic, no impossibility). Actions outside season refused (pass).
