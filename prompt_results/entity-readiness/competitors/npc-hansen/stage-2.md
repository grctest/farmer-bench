# Stage 2: Live arena

This document audits the **live arena** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Install | `createCompetitorArenaState:140-156` builds competitors, rolling 7-day slots and timestamps | source-verified |
| Tick | `createCompetitorSystem:159-230` advances once per completed clock using `lastUpdateYearIndex/lastUpdateDay` guard (`:168-174`) | source-verified |
| Production | `engine/systems.ts:211-212`, `facade.ts:286-291`, `runner/dispatcher.ts:412`; named wrapper `advanceCompetitorArenaState:287-295` (NH-03) | source-verified |

## Gate assessment

Executed: the canonical arena tick is installed in the systems pipeline and guarded to once per completed clock. Effective: NPC NAV/cash and 7-day slots advance. Named-wrapper drift is NH-03.

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Install | `createCompetitorArenaState:140-156` | source-verified |
| Tick | `createCompetitorSystem:159-230` | source-verified |
| Production | `engine/systems.ts:211-212` | source-verified |

## Findings raised by this stage

NH-03
