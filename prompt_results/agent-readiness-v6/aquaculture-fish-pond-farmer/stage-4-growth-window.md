# Stage 4 — Growth window

Stage verdict: **Fully functional by source**. Evidence: **source-verified** (canonical tick re-verified; F14-06 fixed).

## Scope

`advance_aquaculture_night` through the canonical tick system; 120-day growth, mortality/survival, health, season notices, year-boundary arithmetic and whether agent action is required.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `advance_aquaculture_night` registered phase `'*'`, `readOnly: true`, `previewOnly: true` (F14-06). | source-verified |
| Reachable | Preview has no mutation; canonical `aquaculture` system owns growth. | source-verified |
| Executed | `advanceAquacultureNight` (453-606) invoked by the canonical tick, not the preview tool. | source-verified |
| Effective | Growth, daily mortality (`FISH_DAILY_MORTALITY_RATE`), health and water drought effects persist. | source-verified |
| Observable/recoverable | Season notices and `get_fish_pond_status` show growth/health. | source-verified |
| Settled/durable | Mortality/death disposal charges post once; year-boundary arithmetic uses `clock.yearIndex`. | source-verified |
| Repeatable/economical | Preview tool cannot double-advance a live session; second call returns `previewOnly: true`. | source-verified |

## Complete trace

- **Public tool / action and schema:** `advance_aquaculture_night` (read-only preview).
- **Registration and availability predicate:** Phase `'*'`, `readOnly: true` (crop-animal-expansion.ts:701-712).
- **Handler:** `advanceAquacultureNight` is the engine function; preview returns `previewOnly: true` without mutation.
- **Engine mutation:** Canonical `aquaculture` tick advances growth, mortality, health and water.
- **Scheduler / Night caller:** `createStandardSystems`/`runTick` supply the canonical system; `createSession` wires it.
- **Persisted state and invariants:** `assertExpansionState` validates pond seam across ticks/year boundary.
- **Observation / alert:** Growth/health notices with enabling tools.
- **Ledger / NAV / settlement:** Mortality/disposal charges post once; pond/structure in NAV.

Exact source symbols: src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight:453-606 / #FISH_GROWTH_DAYS:48 / #FISH_DAILY_MORTALITY_RATE:119; src/farmbench/engine/systems.ts#createStandardSystems; src/farmbench/engine/tick.ts#runTick; src/farmbench/tools/registry/crop-animal-expansion.ts:701-712.

## Positive path

Advance a stocked pond through 120 days via the canonical tick; assert growth to `FISH_GROWTH_DAYS`, survival and health notices.

## Negative / guard path

Invoke `advance_aquaculture_night` on a live session; assert `previewOnly: true` and unchanged pond state (no double advance).

## Findings raised in this stage

None (F14-06 fixed and re-verified). New in `d65e9624`: drought-bounded unmetered pond water strengthens the live growth input. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`, which changed `pondWaterDeliveredL`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
