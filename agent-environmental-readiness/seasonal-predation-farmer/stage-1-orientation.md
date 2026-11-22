# Stage 1 — Orientation

Before installing controls, the agent needs to see the calendar day and season, the active predator band, its herd's exposure and housing, and its hygiene status. The calendar and a *static* housing guide are readable, but none of the dynamic predation state is in the agent's normal read surface: `HerdObservation` and `get_herd_status` expose no predation, hygiene, risk or band fields, and the per-herd seam is opt-in with no discovery prompt.

## What works

- Calendar/season orientation is live: `buildObservation` publishes a dated view with `day`, `month`, `season`, `phase` (`DateObservation`, `src/farmbench/engine/observe.ts:322-333`), and the clock advances 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`; [[lat.md/simulation#Phase clock]]).
- `get_herd_guide` publishes a *static* per-housing predation signal: `HOUSING_GUIDE_MATRIX` rows carry `predationTakeSharePerNight`, `diseaseMortalityPerDay`, `nightHealthBonus`, egg premium and welfare points for `freerange`/`pasture`/`confinement` (`src/farmbench/engine/housing.ts:85-140`; [[lat.md/community-welfare#Housing and pasture]]). This lets an agent reason about confinement vs range in the abstract.
- `get_herd_status` is a rich read: condition, feed/water reserves, cover days, BCS trend, housing grade, care ledger via `careStatus(herd, state.clock)`, and `mode: herd.housing ?? 'confined'` (`src/farmbench/tools/registry/foundation.ts:71-79,149-260`). Because `checkBarnHygiene` records `bedding` and `clean` care tasks (`predation.ts:339-341`), hygiene rounds are *indirectly* visible as fresh care stamps.
- `manage_predation action=status` is a real read tool that publishes per-herd `events`, `controls`, `disposalMethod`, `beddingConditionPct`, `pestCount` and alert ids (`src/farmbench/tools/registry/predation.ts:99-121`), and its provider-facing schema exposes all needed arguments (`input-schema-fallbacks.json`, `tools.manage_predation`).

## What is broken or missing for an AI agent

- **No predator-band or risk view anywhere.** `PREDATOR_PROFILES` (`predation.ts:24-58`) and `predationRisk` (`:208-249`) are never called by observation. A source-wide caller trace finds `predationRisk` referenced only by `advancePredationNight` at `predation.ts:395`; there is no `predationRisk(...)` call in `observe.ts` or any tool. The agent sees the calendar *season* but not which predator is peaking or the current nightly kill probability. (F-01)
- **`HerdObservation` carries no predation/hygiene state.** The shape is `id`, `speciesId`, `head`, optional feed/water/health/product/weight/lactation plus breeding/calving (`observe.ts:193-210`). No `beddingConditionPct`, `pestCount`, `events`, `controls`, `risk` or `disposalMethod`. `get_herd_status` likewise has no predation fields (`foundation.ts:212-260`). (F-01, F-03)
- **The seam is invisible until opted in.** The canonical opening has a single layer herd with no `predation` key (`scenario.ts:113-126`), and `predationAlerts` skips herds without the seam (`predation.ts:503`). An agent that does not already know to call `manage_predation action=register` gets no predation information at all and no hint that a protected-herd tech tree exists. `manage_predation` is also advertised unconditionally in the registry (no state availability predicate in `predationToolEntries`), so presence of the tool is the only clue. (F-03)
- **Housing mode cannot be changed through tools.** `get_herd_status` reports `mode`, but the only housing mutation (`move_herd`) writes `herd.housingId`, not the `herd.housing` string the fox gate reads (`registry/housing.ts:282-284`; [[lat.md/tool-catalog#Field and animals]]). Orientation therefore shows a `confined` mode the agent cannot switch to `range` (F-02).

## How to fix

- Add a `predation` view to `buildObservation` (alongside the alert sources at `observe.ts:936-973`) with, per opted-in herd: `dominantPredatorId`, `nightlyRiskPct`, `peakDay`/`spreadDays` and `daysToPeak` from `PREDATOR_PROFILES`, `beddingConditionPct`, `pestCount`, `controls` with remaining efficacy, `disposalMethod`, and `registered:boolean`. Call `predationRisk(seed, herd, clock)` to populate `nightlyRiskPct`.
- Extend `HerdObservation` (`observe.ts:193-210`) and the `get_herd_status` mapper (`foundation.ts:212-260`) with the same fields so the primary herd read cannot miss them.
- Add an `enablingTool:'manage_predation'` discovery hint (as an opportunity or notice) when a herd has no predation seam, so the protected-herd tree is discoverable before any loss lands.

## Evidence

Source-verified: `observe.ts:193-210,322-333,936-973`; `predation.ts:24-58,208-249,395,490-535`; `foundation.ts:71-79,149-260`; `housing.ts:85-140`; `registry/housing.ts:282-284`; `registry/predation.ts:99-121`; `scenario.ts:113-126`; `invariants-livestock.ts:179-205`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
