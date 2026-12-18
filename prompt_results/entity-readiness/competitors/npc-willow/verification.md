# Verification - `npc-willow`

## Fixed audit configuration

| Knob | Value | Source |
|---|---|---|
| Seed | `1` | fixed-mode fallback, `src/farmbench/settings.ts#resolveSeed` |
| Ruleset | `realism_v1` | sole ruleset, `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Opening scenario | `standard` (canonical) | `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Horizon | 365 days / 1,460 ticks | `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR` |
| Difficulty / observability | `standard` / `full` (defaults) | `src/farmbench/engine/run-config.ts`, `src/farmbench/runner/difficulty.ts` |

No runtime probe is authorized, so no engine execution backs any claim here. Arithmetic labelled "derived" was computed from source constants (and, for opening jitter, by recomputing the documented `canonicalHash` input outside the project). That is source-derived arithmetic, not a dispatcher probe.

## Checked (source-first)

Documentation read before any prior report: every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Focus sections: `events-markets.md#Supply shocks and competitors`, `runner-internals.md#Scripted dispatch, competitors, play, stance`, `enterprise-economics.md#Apiary quality`, `scoring.md`.

Source read along the entity loop:

- Catalog: `src/farmbench/catalog/data/competitors/competitors.json`, `src/farmbench/catalog/competitors.ts`, `src/farmbench/catalog/schemas.ts` (`CompetitorDefinitionSchema`), `src/farmbench/catalog/loader.ts` (`assertCompetitorReferences`, `freezeCatalogBundle`), `src/farmbench/catalog/provisional.ts` (competitor rows), `src/farmbench/catalog/data/community/neighbours.json`.
- Arena: `src/farmbench/engine/competitor-arena.ts` (all exports), `src/farmbench/runner/competitors.ts` (all exports), `src/farmbench/validity/competitors.ts`.
- Wiring: `src/farmbench/engine/facade.ts` (`createRun`, `endPhase`), `src/farmbench/runner/dispatcher.ts` (`createSession`), `src/farmbench/engine/systems.ts` (`standardSystemNames`, `createStandardSystems`), `src/farmbench/engine/tick.ts` (`CANONICAL_SYSTEM_ORDER`, `runTick`).
- Settlement/observation: `src/farmbench/engine/scoring.ts` (`npcCapacityNavAdjustmentCents`, `scoreFarmRun`, `computeNav`), `src/farmbench/tools/registry/advanced-systems.ts` (`get_competitors`), `src/farmbench/tools/registry/foundation.ts` (`get_shared_market`, `get_elevator_slots`), `src/farmbench/tools/registry/logistics.ts` (`competitorQueueBuForDay`, `withFarmSlotReservation`, `scheduleHaulBooking`, `schedule_delivery`), `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (spot sale and `scheduleHaul`), `src/farmbench/engine/contractor-capacity.ts` (`bookContractor`, `contractorPoolCrewDays`), `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/state/advanced-systems-state.ts`, `src/farmbench/engine/state/invariants-advanced-systems.ts`.
- Reporting: `src/farmbench/season/reports.ts` (`BoardSource`, `tagBoardRows`, `joinBoardViews`), `src/_astro/src/game/competitor-plan.ts`, `src/_elysia/app/src/sessions/records.ts`.

## Verified claims about the scripted actor

- Opening economics read only the catalog definition and the run seed (`competitorOpeningEconomics`).
- The tick reads only `state.competitors` and the completed clock (`advanceCompetitorArenaState` lines 271-275); it does not read farm cash, fields, herds, inventory or the market.
- The one farm-derived value it preserves is `elevatorSlots[].farmBookedUnits`, a mirror of the farm's own delivery reservations (`withFarmSlotReservation`). It is preserved by slot id and is not used in any competitor NAV, return or supply computation.

## Not checked / not run

- No `bun test`, no aggregate `check` chain, no lint/type gate, no reference-year script, no dispatcher probe, no engine execution, no live model provider. The constraints explicitly forbid them.
- No runtime replay of the arena, the elevator booking gate, the NAV adjustment or the tools. Every runtime behavior claim is marked **not re-probed**.
- No semantic search tool was used; files were located by direct glob/grep and read directly.
- Tests were not used as evidence. Two generic arena test files exist (`tests/unit/engine/enh-competitor-arena-authority.test.ts`, `tests/unit/runner/drivers-scenarios-competitors.test.ts`) and no test names `npc-willow`; their pass/fail status is unknown here.

## Evidence classes

| Class | Where it appears |
|---|---|
| **source-verified** | all current-code claims: catalog loading, opening, tick, slots, gates, tools, scoring, reporting |
| **committed-artifact** | `competitors.json`, `neighbours.json`, `parcels.json`, `lat.md/` statements, the prior report's preserved IDs |
| **runtime-probed** | **none** |
| **historical** | the prior `npc-willow` report's NW-01..NW-06 claims; used only for ID continuity |

## Prior-report crosswalk

| Prior ID | Current status |
|---|---|
| NW-01, NW-02, NW-03 | resolved by the remediation (NAV lever applied; capacity/basis/relative-NAV rows published). Not re-reported as open. |
| NW-04 | retained, severity raised Low -> High: identity split + no apiary enterprise. |
| NW-05 | retained, Medium: the concern is inverted - pooled occupancy is 100%, so `npc-willow` has exactly zero marginal units. |
| NW-06 | retained as a High evidence limit: still no fixed-seed entity proof. |
| new | NW-07, NW-08, NW-09, NW-10, NW-11, NW-12, NW-13, NW-14, NW-15, NW-16, NW-17 |

## Residual limits

- Exact runtime hashes and the exact seed-1 NAV path were not executed; opening values in stage 2 are derived arithmetic and bounded by source.
- Whether a specific agent run hits `SLOT_FULL` depends on delivery enforcement being on; the source path proves it for same-day elevator sales once `state.elevator` exists, but no run was made.
- The design intent of a 100%-booked NPC elevator pool is not documented; NW-07 states the consequence rather than asserting intent.
- The catalog is data; a future catalog edit can change the pooled percentages. All arithmetic here is for the committed rows (35/20/55/10%, 60 acres for `npc-willow`).
