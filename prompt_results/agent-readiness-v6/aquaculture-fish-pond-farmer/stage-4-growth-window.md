# Stage 4 — Growth window

Stage verdict: **Fully functional by source**.

## Scope

`advance_aquaculture_night` through the canonical tick system, 120-day growth, mortality/survival, health, season notices, year boundary.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `advance_aquaculture_night` through the canonical tick system, 120-day growth, mortality/survival, health, season notices, year boundary. | source-verified |
| Reachable | `advance_aquaculture_night` is a registered read-only preview (phase `'*'`); growth is owned by the `aquaculture` tick system. | source-verified |
| Executed | `createAquacultureSystem` is always in `createStandardSystems` (systems.ts:198) and `CANONICAL_SYSTEM_ORDER` (tick.ts:34); the preview tool cannot advance a live session. | source-verified |
| Effective | `advanceAquacultureNight` is night-gated, derives drought/weather, care recency, ration, mortality, notices and year-boundary growth days. | source-verified |
| Observable/recoverable | Season notices (`POND_SEASON`) and status expose growth vs. wall-clock days. | source-verified |
| Settled/durable | Mortality disposal cash effects post inside the night pass once per night. | source-verified |
| Repeatable/economical | Advance 120 nights with planned ration and timely care; assert `growthDays` reaches 120 and harvest readiness flips. / Call `advance_aquaculture_night` during a live session; assert `previewOnly: true` and unchanged pond growth (no double advance). | source-verified |

## Complete trace

- **Public tool / action and schema:** `advance_aquaculture_night` through the canonical tick system, 120-day growth, mortality/survival, health, season notices, year boundary.
- **Registration and availability predicate:** `advance_aquaculture_night` is a registered read-only preview (phase `'*'`); growth is owned by the `aquaculture` tick system.
- **Handler:** `createAquacultureSystem` is always in `createStandardSystems` (systems.ts:198) and `CANONICAL_SYSTEM_ORDER` (tick.ts:34); the preview tool cannot advance a live session.
- **Engine mutation:** `advanceAquacultureNight` is night-gated, derives drought/weather, care recency, ration, mortality, notices and year-boundary growth days.
- **Scheduler / Night caller:** Called by the canonical `aquaculture` system inside `runTick`; no second caller advances a live pond.
- **Persisted state and invariants:** Growth days, health, survival and notices persist; `assertExpansionState` bounds ponds.
- **Observation / alert:** Season notices (`POND_SEASON`) and status expose growth vs. wall-clock days.
- **Ledger / NAV / settlement:** Mortality disposal cash effects post inside the night pass once per night.

Exact source symbols: src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight; src/farmbench/engine/systems.ts#createAquacultureSystem; src/farmbench/engine/tick.ts#runTick; src/farmbench/engine/animal-enterprises.ts#fishPondStatus.

## Positive path

Advance 120 nights with planned ration and timely care; assert `growthDays` reaches 120 and harvest readiness flips.

## Negative / guard path

Call `advance_aquaculture_night` during a live session; assert `previewOnly: true` and unchanged pond growth (no double advance).

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
