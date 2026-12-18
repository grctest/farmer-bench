# Verification - `npc-orchard`

## Fixed audit configuration

| Knob | Value |
|---|---|
| Seed reasoned about | `audit-npc-orchard-2026` (not executed) |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (canonical) |
| Horizon | 365 days / 1,460 ticks (4 phases x 365 days) |
| Catalog | bundled 4-row competitor catalog |

The seed fixes the deterministic path being discussed; the quoted bounds are source-derived and hold for every seed.

## Checked (source-first)

- Design docs: `lat.md/lat.md`, `lat.md/events-markets.md`, `lat.md/runner-internals.md`, `lat.md/scoring.md`, `lat.md/marketing-channels.md`, `lat.md/machinery-labor.md`, `lat.md/simulation.md`, `lat.md/validity-evidence.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/catalog-loaders.md`, `lat.md/invariants.md`, plus a competitor-wide grep of every non-test file under `lat.md/`; root `README.md`/`CHANGELOG.md` were not the source of any claim below.
- Catalog row: `src/farmbench/catalog/data/competitors/competitors.json` (`npc-orchard`), `src/farmbench/catalog/schemas.ts#CompetitorDefinitionSchema`, `src/farmbench/catalog/competitors.ts`, `src/farmbench/catalog/loader.ts#assertCompetitorReferences`.
- Engine: `src/farmbench/engine/competitor-arena.ts` (opening, jitter, slots, summary, advance), `src/farmbench/engine/facade.ts` (`createRun`, `endPhase`), `src/farmbench/engine/systems.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/scoring.ts` (`npcCapacityNavAdjustmentCents`, `withNpcCapacityAdjustment`, `scoreFarmRun`, `ENVIRONMENTAL_QUALITY_PRODUCERS`), `src/farmbench/engine/state/nav.ts`, `src/farmbench/engine/state/advanced-systems-state.ts`, `src/farmbench/engine/state/invariants-advanced-systems.ts`, `src/farmbench/engine/contractor-capacity.ts`, `src/farmbench/engine/shop.ts`, `src/farmbench/engine/custom-job-market.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/elevator.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`.
- Tools/runner: `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool`, `src/farmbench/tools/registry/foundation.ts#sharedMarketReport`/`elevatorSlotReport`, `src/farmbench/tools/registry/logistics.ts` (receiving bands, `schedule_delivery`, `scheduleHaulBooking`, `competitorQueueBuForDay`, `withFarmSlotReservation`), `src/farmbench/tools/registry/machinery/hire-contractor.ts#contractorContext`, `src/farmbench/tools/registry.ts`, `src/farmbench/runner/competitors.ts`, `src/farmbench/validity/competitors.ts`, `src/farmbench/runner/dispatcher.ts#createSession`, `src/farmbench/runner/results.ts`, `src/farmbench/season/reports.ts`, `src/farmbench/providers/prompt.ts#visibleToolNames`.
- Web observation: `src/_astro/src/game/competitor-plan.ts`, `src/_astro/src/components/game/neighbours-desk.tsx`, `src/_elysia/app/src/sessions/observation.ts` (competitor desk view).
- Committed tests/artifacts read but **not run**: `tests/unit/engine/enh-competitor-arena-authority.test.ts`, `tests/unit/contractmarket-fixes-elevator-slots.test.ts`, `tests/unit/entity-readiness/workers-neighbour-farmer.test.ts`, `tests/unit/entity-readiness/workers-elevator-buyer.test.ts`, `tests/standing-pricing.test.ts`, `tests/unit/validity/g2-integration.test.ts`, `tests/unit/runner/drivers-scenarios-competitors.test.ts`, `ux_playwright/specs/plan-prompt/competitor-02-npc-orchard.e2e.ts`, `docs/reference/scripted-year-baseline.json`.
- Git history read-only (`git log`/`git blame`) to date the pooled elevator cap (2026-11-29) against the catalog percentages (2026-11-10). That is **historical** context only.

## Not checked

- No `bun test`, no check chain, no dispatcher probe, no live model provider: none was authorized. No runtime behaviour is claimed.
- The exact seed-specific `competitorJitter` values were not computed (would require executing `canonicalHash`), so opening values are given as exact source-derived bounds.
- The exact 200-name prompt slice was not rendered.
- The e2e/UX assertions were not executed.

## Evidence classes used

- **source-verified** - read from current source (code, arithmetic).
- **committed-artifact** - catalog JSON, committed tests, committed reference baselines; dated evidence, not proof today's source behaves identically.
- **runtime-probed** - none in this audit.
- **historical** - prior reports and the committed e2e spec comment; used only for context, never for current status.

## How to re-verify (not performed here)

1. Run one fixed-seed session on seed `audit-npc-orchard-2026` and call `get_competitors`, `get_shared_market`, `get_elevator_slots`; compare `bookedUnitsByOwner` and slot rows with the stage-1/2 tables.
2. Attempt `schedule_delivery` for 100 bu on the current day and on day+8; the source predicts `SLOT_FULL` then `OK` (NO-07).
3. Compare `hire_contractor`'s quoted remaining capacity with `get_competitors.contractorCapacity` for the same service/week (NO-08).
4. Compare `get_nav` with `scoreFarmRun(state, state).terminal.total` (NO-10).
5. Run `bun test tests/unit/contractmarket-fixes-elevator-slots.test.ts tests/unit/entity-readiness/workers-neighbour-farmer.test.ts tests/standing-pricing.test.ts` to confirm the committed expectations that the pooled cap contradicts (NO-07).

## Limitations

This is a source-only audit. It can establish defects and impossibilities from the code (e.g. pooled NPC bookings equal capacity), but it cannot establish that any dispatcher path succeeds at runtime. Findings are ranked by source evidence; the 3 High technical findings (NO-07, NO-08, NO-09) plus NO-05 and the economic NO-17 are the ones a runtime replay should confirm first.
