# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Recorded follow-up configuration

| Setting | Value |
|---|---|
| Seed | `orchard-audit-2026` |
| Ruleset | `realism_v1` |
| Opening scenario | `createRun({ seed: 'orchard-audit-2026' })` with the loaded catalog and default real opening |
| Horizon | 365 crop days / 1,460 ticks |
| Runtime status | Not re-probed; no explicit operator authorization |

The entity being audited is the catalog competitor `npc-orchard`. A competitor is a scripted actor and must never read private live farm state. The source inspection confirms that `competitorOpeningEconomics` reads only its definition and the shared seed; the arena tick reads the shared public market close and mirrors farm deliveries into the shared slot projection, not private farm inventory, cash or yield decisions.

## Required source anchors

All anchors below are present in the current tree and were checked statically. Private helper anchors are marked as private where that is the actual source shape; being private is not treated as a finding.

| Anchor | File present | Symbol present | Export status | Live caller / registration | Evidence class |
|---|---:|---:|---|---|---|
| `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics` | yes | yes | export | `createCompetitorArenaState`, runner `competitorFarm` | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` | yes | yes | export | `facade.ts#endPhase`, `dispatcher.ts#createSession` | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` | yes | yes | export | `createCompetitorSystem`; preview/validity tests | `source-verified` |
| `src/farmbench/runner/competitors.ts#shareArenaCapacity` | yes | yes | export | `advanced-systems.ts#competitorsTool` | `source-verified` |
| `src/farmbench/runner/competitors.ts#relativeNavRanking` | yes | yes | export | `advanced-systems.ts#competitorsTool`, `validity/competitors.ts` | `source-verified` |
| `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` | yes | yes | export | `state/nav.ts#navFor`, `scoring.ts#scoreFarmRun` | `source-verified` |
| `src/farmbench/tools/registry/advanced-systems.ts#get_competitors` | yes | yes (registered tool name; private handler is `competitorsTool`) | private handler, provider-visible registry entry | `TOOL_REGISTRY` | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#elevatorSlots` | yes | yes | private helper | `createCompetitorArenaState`, `advanceCompetitorArenaOneDay` | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#createCompetitorArenaState` | yes | yes | export | `facade.ts#createRun` | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary` | yes | yes | export | foundation/shared-market and advanced-systems reads | `source-verified` |
| `src/farmbench/engine/competitor-arena.ts#npcContractorSharePct` | yes | yes | export | `hire-contractor.ts#contractorContext`, foundation shared-market report | `source-verified` |
| `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` | yes | yes | export | `schedule_delivery`, `scheduleHaulBooking`, `sell_spot` path | `source-verified` |
| `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` | yes | yes | private helper | `invokeE2` for `get_shared_market` | `source-verified` |
| `src/farmbench/tools/registry/foundation.ts#elevatorSlotReport` | yes | yes | private helper | `invokeE2` for `get_elevator_slots` | `source-verified` |
| `src/farmbench/engine/contractor-capacity.ts#contractorAdjustedRemainingPct` | yes | yes | export | `contractorContext` consumers, `get_shared_market`, `get_competitors` | `source-verified` |
| `src/farmbench/engine/contractor-capacity.ts#contractorAvailableCrewDays` | yes | yes | export | `hire_contractor` booking gate | `source-verified` |
| `src/farmbench/engine/state/nav.ts#navFor` | yes | yes | export | `get_nav_breakdown` and opening NAV callers | `source-verified` |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | export | run scoring/finalization | `source-verified` |
| `src/farmbench/validity/competitors.ts#relativeNavEvidence` | yes | yes | export | validity/evidence helpers | `source-verified` |

The previous report's claim that two anchors were defective solely because they were not exported is withdrawn. A private helper is a valid implementation detail; its defect status depends on behaviour and callers, not export visibility.

## Source files inspected

- `src/farmbench/catalog/data/competitors/competitors.json`
- `src/farmbench/catalog/competitors.ts`
- `src/farmbench/catalog/schemas.ts`
- `src/farmbench/catalog/loader.ts`
- `src/farmbench/engine/competitor-arena.ts`
- `src/farmbench/engine/facade.ts`
- `src/farmbench/engine/systems.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/contractor-capacity.ts`
- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/market-system.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/nav.ts`
- `src/farmbench/engine/state/advanced-systems-state.ts`
- `src/farmbench/engine/state/invariants-advanced-systems.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/runner/competitors.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/results.ts`
- `src/farmbench/season/reports.ts`
- `src/farmbench/validity/competitors.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/registry/observability.ts`
- The matching competitor/elevator tests under `tests/unit/` and `tests/unit/entity-readiness/` were read as source evidence of intended contracts, not executed.

## Design documents read

All 59 direct non-test Markdown files under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) were read, plus root `README.md` and `CHANGELOG.md`. The focal sections were:

- `lat.md/lat.md`
- `lat.md/events-markets.md#Supply shocks and competitors`
- `lat.md/runner-internals.md#Scripted dispatch, competitors, play, stance`
- `lat.md/scoring.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`

## Static consistency checks

- `TOOL_REGISTRY` contains one provider-visible registration for `get_competitors`, `get_shared_market`, and `get_elevator_slots`.
- `createRun` attaches exactly one `createCompetitorArenaState` result when `catalog.competitors` is present and competitor mode is not disabled.
- `get_competitors` / `get_shared_market` / `get_elevator_slots` all execute without writing farm state (read-only/derived observations).
- Source arithmetic: the four declared contractor capacities total 120%; adding the farm base of 100% yields an NPC share of 54.55%, and `npc-orchard` alone represents 20/120 of the NPC pool. The elevator owner declarations total 6,000 bu/day while the farm-reserved pool caps the shared NPC booking at 4,000 bu/day.
- `clearSharedMarket` has no engine/settlement caller; its only source caller is the display path in `advanced-systems.ts#competitorsTool`.

## Checks not run

- `bun test`
- full check chain
- any live model provider call
- any fixed-seed public-dispatcher probe

Accordingly, all runtime claims remain unverified, and this audit makes no profitability claim for seed 1 or any other seed.

## Report integrity

- No source, test, catalog, configuration or `lat.md/` file was modified.
- The report folder was overwritten only under `prompt_results/entity-readiness/competitors/npc-orchard/`.


---

# Implementation verification (2026-12-31)

Post-remediation checks run against the current tree. The original 2026-12-28 static verification above is preserved as historical evidence.

## Files changed

- `src/farmbench/engine/competitor-arena.ts`
- `src/farmbench/engine/state/advanced-systems-state.ts`
- `src/farmbench/engine/state/invariants-advanced-systems.ts`
- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/market-system.ts`
- `src/farmbench/runner/competitors.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/catalog/loader.ts`
- `src/farmbench/catalog/data/competitors/competitors.json`
- `tests/unit/entity-readiness/npc-orchard-readiness.test.ts` (new)
- `tests/unit/engine/enh-competitor-arena-authority.test.ts` (updated stale summary contract)
- `tests/unit/entity-readiness/competitors-elevator-queue.test.ts` (updated stale parcel and queue-cadence expectations)

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/npc-orchard-readiness.test.ts` | 9 pass, 0 fail (NO-09 through NO-17 regressions) |
| `bun test tests/unit/engine/enh-competitor-arena-authority.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/entity-readiness/competitors-elevator-queue.test.ts` | 9 pass, 0 fail |
| `bunx biome check --write <touched files>` | exit 0, 28 pre-existing style warnings, 0 errors |
| `bun test tests/unit/engine/run-competitors-option.test.ts` | 2 pass, 1 fail — pre-existing unrelated `createRun` observability validation failure ("an unknown observability level is refused"), untouched by this work |
| `bun test tests/unit/runner/drivers-scenarios-competitors.test.ts` | environment-limited: killed after 60s (long lifecycle-driver run) |
| `bun run types` | environment-limited: timed out at 100s (whole-repo `tsc --noEmit`) |
| `bun /tmp/probe-npc-orchard.ts` | confirmed NO-10 rows agree (41.44% on all three surfaces), NO-11 relative farm NAV equals `navFor`, slot owners sum to 4000, NO-14/15/16 fields present |
| `bun /tmp/probe2.ts` | confirmed `get_competitors` farm relative NAV (`22151886`) equals `navFor(state, 'holding').cents` (`22151886`) with occupancy `0.619457` |
| `bun /tmp/probe3.ts` | confirmed market close corn price with roster `436` vs empty `446`, idempotent on repeated same completed clock |
| `bun /tmp/probe4.ts` | 60-day replay: corn pressure ratio settled at `0.9763` (no compounding or runaway) |

## Fixed seed

Seed `orchard-audit-2026`, ruleset `realism_v1`, loaded catalog with default starting state. Targeted market/tool probes only; the full 365-day / 1,460-tick dispatcher replay was not run.

## Golden / reference artifacts

Not regenerated per task constraints. `tests/golden/canary-hashes.ts` (catalog hash, opening state hash, sampled price/state hashes) and any reference-year/API-manifest outputs embedding state or catalog hashes are expected to be stale. Comparability impact: competitor-enabled runs now carry persisted pressure/debt/owner-allocation fields and a lower grain basis; competitor-absent market pricing is unchanged.
