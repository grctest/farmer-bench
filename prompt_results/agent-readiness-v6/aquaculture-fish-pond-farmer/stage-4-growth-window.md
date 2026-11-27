# Stage 4 — Growth window

Stage verdict: Fully supported by source — the canonical tick advances ponds (120-day growth, survival, health, notices, year arithmetic); the registered night tool is non-interactive and cannot double-advance a live session.

## Scope

Trace `advance_aquaculture_night` through the canonical tick system, not merely its night-phase registry entry; 120-day growth, mortality/survival, health, season notices, year boundaries, and required agent action.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`advance_aquaculture_night`, phase `N`) | source-verified |
| Provider schema / fallback / aliases | n/a for the canonical system; night tool has no required args | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` rejects mutations in the non-interactive night phase; reflection allows only memory/read tools (`availableToolsForSession`) | source-verified |
| Handler | the night tool calls `advanceAquacultureNight` directly, but is unreachable in interactive play | source-verified |
| Engine mutation | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` (growth days, survival, health, year-boundary marks) | source-verified |
| Scheduler / Night caller | canonical `src/farmbench/engine/systems.ts#createAquacultureSystem` calls `advanceAquacultureNight` with `context.completedClock` and `systemSeed`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` includes the slot; `src/farmbench/runner/dispatcher.ts#createSession` builds systems | source-verified |
| Persisted state / invariants | pond state in `extendedSystems.aquaculture.ponds`; `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | source-verified |
| Observation | `fishPondStatus` growth/survival/harvestReady; season notices | source-verified |
| Ledger / NAV / scoring | no cash posting during growth; pond structure/inventory value in `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

`FISH_GROWTH_DAYS = 120`, `FISH_DAILY_MORTALITY_RATE = 0.005`; the canonical tick advances growth regardless of agent action, and `fishPondStatus` reports `harvestReady` after the window.

## Negative / guard path

The phase-`N` tool cannot be invoked by an interactive agent; even if it were, it would run in addition to the canonical system. This is a documented drift (Low finding in findings-and-fixes.md) but does not constitute a live double-advance in current dispatch.

## Source citations

- `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`, `#FISH_GROWTH_DAYS`, `#FISH_DAILY_MORTALITY_RATE`
- `src/farmbench/engine/systems.ts#createAquacultureSystem`, `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`
- `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`

## Findings

No high/medium stage defect. The unreachable night tool is recorded as a Low drift in findings-and-fixes.md.
