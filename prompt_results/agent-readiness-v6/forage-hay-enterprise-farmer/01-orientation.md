# Stage 1 — Orientation

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Tool / schema | Registration & availability | Handler → mutation | Night caller | Persisted state | Observation | Ledger / NAV | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|
| `manage_forage action=status` | **Single** registration: `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` order 24.85, domain `field_work`, phase `M/A/E` (read action inherits the mutation phase — F23-07) | Read-only branch: windrows with moisture band + `cureAdvice`, lots (incl. `testedRfv`, `combustionRiskPct`), `cutWindow` (3-day seeded forecast) when windrows active, `pendingTests` count, `availableKg`, `coverDays`, budget + `forageBudgetClosure`, storage/crop bands, `alerts` (ids) | — | Reads `extendedSystems.forage` (`forageFor`) | Is the observation | None | source-verified | Pass |
| `get_field_status` | `observabilityToolEntries` order 1.5, phase `*` | Read-only (22-stage trace: soil, stand, trafficable, history) | — | Reads fields | Is the observation | None | source-verified | Pass |
| `get_weather_forecast` | Registry observe group, phase `*` (not re-traced line-by-line; existence in phase index via `toolsForPhase`) | Read-only forecast | — | — | Is the observation | None | source-verified (existence) | Pass |
| `get_profit_levers` | `registry/profit-levers.ts` group in `TOOL_REGISTRY` (registry.ts line 91 import) | Read-only levers | — | Reads state | Is the observation | None | source-verified (existence) | Pass |
| Farm observation tail | `observe.ts#buildObservation` core | `observe-views.ts` spreads `forageAlerts(state)` (line 3401) | Alerts recomputed per observation from persisted forage seam | — | `forage:ready:*`, `forage:rain:*`, `forage:combustion:*` (high), `forage:cover` (high) with messages naming `manage_forage status`/`sell_forage` | — | source-verified | Pass |

## Trace

Status discloses everything the prompt asks for at orientation: eligible crops are the actual `FORAGE_CROPS` set — exactly two ids, `alfalfa` and `cover_mix` (`forage.ts:80`) — with published bands copied from the catalog handling profile for alfalfa (safe 15–18%, cut 20–30%, target 18%) and provisional bands for cover_mix; storage bands/capacities are in `FORAGE_STORAGE`/`FORAGE_STORAGE_CAPACITY_KG` (`forage-constants.ts`, re-exported by `forage.ts`). Windrow cure advice is state-derived per field (`moistureBandReason`, `cureAdvice`); the cut window uses `dailyWeather(seed, day+offset)` for offsets 0–2 and `forageCutWindow` (dry = no day with precip >1 mm). Note the forecast source is the **regional** `dailyWeather(seed, day)`, not the field-microclimate `weatherForField` used by agronomy — the same simplification the curing pass itself uses (`advanceCuring` also calls `dailyWeather(seed, day)`), so status and cure agree with each other even where both differ from per-field agronomy weather. Recorded as friction under F23-07.

`availableForageKg` reads held inventory quantities (not stale provenance `quantityKg`), so cover after daytime feeding/sales is honest at status time; the per-lot `quantityKg` in the same payload can lag a daytime sale/feeding until the Night reconciliation or `sellSpotLot` sync (Stage 6) — see Stage 5.

## Gate verdict: Pass with friction

Exposed ✓ (exactly one `manage_forage` entry; `TOOL_BY_NAME` uniqueness is asserted at registry construction, registry.ts line 641) Reachable ✓ in M/A/E — status is unavailable in night/reflection phases because the whole tool is `M/A/E` (F23-07, Low) Effective ✓ (persisted bands/state, seeded forecast disclosed as forecast) Observable ✓.
